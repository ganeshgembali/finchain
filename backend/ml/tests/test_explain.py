import numpy as np
import pandas as pd
import pytest

from app.explain import ExplanationError, RiskExplainer, _positive_base, _positive_class
from app.features import MODEL_FEATURES, feature_frame
from app.service import PredictionService, build_summary, classify_risk, format_value
from app.training.pipeline import FOREST, LOGISTIC
from tests.conftest import RISKY, SAMPLE


# ---------- SHAP output-shape normalisation (shape differs by shap version / explainer) ----------
def test_positive_class_handles_every_known_shap_layout():
    two_class = np.arange(3 * 4 * 2, dtype=float).reshape(3, 4, 2)
    np.testing.assert_array_equal(_positive_class(two_class, 3, 4), two_class[:, :, 1])
    as_list = [np.zeros((3, 4)), np.ones((3, 4))]
    np.testing.assert_array_equal(_positive_class(as_list, 3, 4), np.ones((3, 4)))
    plain = np.full((3, 4), 2.0)
    np.testing.assert_array_equal(_positive_class(plain, 3, 4), plain)


def test_positive_class_rejects_unexpected_shapes():
    with pytest.raises(ExplanationError):
        _positive_class(np.zeros((2, 5)), 3, 4)


def test_positive_base_picks_class_one():
    assert _positive_base(0.3) == 0.3
    assert _positive_base(np.array([0.7, 0.3])) == 0.3
    assert _positive_base([0.7, 0.3]) == 0.3


# ---------- real explainers for both candidate model types ----------
@pytest.fixture(params=[LOGISTIC, FOREST])
def explainer_and_bundle(request, lr_bundle, rf_bundle):
    bundle = lr_bundle if request.param == LOGISTIC else rf_bundle
    return RiskExplainer(bundle), bundle


def test_explainer_type_and_output_space(explainer_and_bundle):
    explainer, bundle = explainer_and_bundle
    if bundle.model_type == LOGISTIC:
        assert (explainer.method, explainer.output_space) == ("SHAP LinearExplainer", "log-odds")
    else:
        assert (explainer.method, explainer.output_space) == ("SHAP TreeExplainer", "probability")


def test_shap_shape_and_additivity_for_the_default_class(explainer_and_bundle, dataset):
    explainer, bundle = explainer_and_bundle
    X = feature_frame(dataset.head(50))
    base, values, output = explainer.explain_frame(X)
    assert values.shape == (50, len(MODEL_FEATURES))
    assert np.isfinite(values).all()
    np.testing.assert_allclose(base + values.sum(axis=1), output, atol=1e-4)
    # the model output is for class 1 (default), not class 0
    probs = bundle.pipeline.predict_proba(X)[:, 1]
    if explainer.output_space == "probability":
        np.testing.assert_allclose(output, probs, atol=1e-9)
    else:
        np.testing.assert_allclose(1 / (1 + np.exp(-output)), probs, atol=1e-9)


def test_contributions_point_in_the_right_direction(explainer_and_bundle):
    explainer, _ = explainer_and_bundle
    risky = explainer.explain(feature_frame(pd.DataFrame([RISKY])))
    safe = explainer.explain(feature_frame(pd.DataFrame([SAMPLE])))
    # Poor repayment history raises risk for the risky borrower and lowers it for the safe one.
    assert risky.contributions["repaymentHistoryScore"] > 0 > safe.contributions["repaymentHistoryScore"]
    assert risky.contributions["projectedObligationRatio"] > 0 > safe.contributions["projectedObligationRatio"]
    assert sum(risky.contributions.values()) > sum(safe.contributions.values())


def test_changing_one_input_moves_probability_in_the_direction_shap_reports(explainer_and_bundle):
    explainer, bundle = explainer_and_bundle
    base = {**SAMPLE}
    worse = {**SAMPLE, "repaymentHistoryScore": 10}
    p_base = bundle.pipeline.predict_proba(feature_frame(pd.DataFrame([base])))[0, 1]
    p_worse = bundle.pipeline.predict_proba(feature_frame(pd.DataFrame([worse])))[0, 1]
    assert p_worse > p_base
    c_base = explainer.explain(feature_frame(pd.DataFrame([base]))).contributions["repaymentHistoryScore"]
    c_worse = explainer.explain(feature_frame(pd.DataFrame([worse]))).contributions["repaymentHistoryScore"]
    assert c_worse > c_base


def test_global_importance_is_sorted_and_normalised(explainer_and_bundle, dataset):
    explainer, _ = explainer_and_bundle
    imp = explainer.global_importance(feature_frame(dataset.head(200)))
    assert [r["feature"] for r in imp] != []
    assert {r["feature"] for r in imp} == set(MODEL_FEATURES)
    vals = [r["meanAbsShap"] for r in imp]
    assert vals == sorted(vals, reverse=True)
    assert sum(r["share"] for r in imp) == pytest.approx(1.0)
    # the features the labels were built from should matter more than tenure alone
    top3 = {r["feature"] for r in imp[:4]}
    assert top3 & {"projectedObligationRatio", "installmentToIncomeRatio", "repaymentHistoryScore", "loanToAnnualIncomeRatio"}


# ---------- service: category, factors and wording ----------
@pytest.mark.parametrize("p,expected", [(0.0, "LOW"), (0.1499, "LOW"), (0.15, "MEDIUM"), (0.3999, "MEDIUM"), (0.40, "HIGH"), (1.0, "HIGH")])
def test_classify_risk_boundaries(p, expected):
    assert classify_risk(p, 0.15, 0.40) == expected


def test_service_rejects_bad_thresholds(lr_bundle):
    for m, h in [(0.4, 0.15), (0.2, 0.2), (0.0, 0.5), (0.2, 1.0)]:
        with pytest.raises(ValueError):
            PredictionService(lr_bundle, m, h)


def test_low_and_high_inputs_get_low_and_high_categories(lr_bundle, rf_bundle):
    for bundle in (lr_bundle, rf_bundle):
        svc = PredictionService(bundle, 0.15, 0.40)
        low, high = svc.predict(SAMPLE), svc.predict(RISKY)
        assert low["assessment"]["riskCategory"] == "LOW"
        assert high["assessment"]["riskCategory"] == "HIGH"
        assert high["assessment"]["defaultProbability"] > low["assessment"]["defaultProbability"]


def test_medium_category_is_reachable_and_follows_configured_thresholds(lr_bundle):
    p = PredictionService(lr_bundle, 0.15, 0.40).predict(SAMPLE)["assessment"]["defaultProbability"]
    assert PredictionService(lr_bundle, p / 2, p * 2).predict(SAMPLE)["assessment"]["riskCategory"] == "MEDIUM"
    assert PredictionService(lr_bundle, p * 0.5, p * 0.9).predict(SAMPLE)["assessment"]["riskCategory"] == "HIGH"
    assert PredictionService(lr_bundle, p * 1.1, p * 2).predict(SAMPLE)["assessment"]["riskCategory"] == "LOW"


def test_prediction_payload_is_complete_and_consistent(lr_bundle):
    out = PredictionService(lr_bundle, 0.15, 0.40).predict(RISKY)
    a, e = out["assessment"], out["explanation"]
    assert 0 <= a["defaultProbability"] <= 1
    assert a["modelVersion"] == "logistic_regression-test"
    assert out["inputFeatures"]["monthlyIncome"] == 15000
    assert out["derivedFeatures"]["debtToIncomeRatio"] == pytest.approx(0.6)
    factors = e["topFactors"]
    assert 1 <= len(factors) <= 5
    mags = [abs(f["contribution"]) for f in factors]
    assert mags == sorted(mags, reverse=True)
    for f in factors:
        assert f["direction"] == ("INCREASES_RISK" if f["contribution"] > 0 else "DECREASES_RISK")
    assert factors[0]["direction"] == "INCREASES_RISK" or any(f["direction"] == "INCREASES_RISK" for f in factors)
    assert "not a decision" in e["summary"] and "HIGH risk" in e["summary"]
    assert e["contributionUnit"] == "log-odds" and e["method"] == "SHAP LinearExplainer"
    assert "lender decides" in out["disclaimer"]


def test_summary_text_only_mentions_the_factors_it_was_given():
    text = build_summary(0.5, "HIGH", [
        {"feature": "repaymentHistoryScore", "label": "Repayment history score", "value": 20.0, "direction": "INCREASES_RISK"},
    ])
    assert "50.0%" in text and "HIGH risk" in text and "20/100" in text
    assert "lowered" not in text
    only_down = build_summary(0.05, "LOW", [
        {"feature": "monthlyIncome", "label": "Monthly income", "value": 90000.0, "direction": "DECREASES_RISK"},
    ])
    assert "raised" not in only_down and "₹90,000" in only_down


def test_format_value_by_kind():
    assert format_value("monthlyIncome", 1234567) == "₹1,234,567"
    assert format_value("tenureMonths", 12.0) == "12"
    assert format_value("incomeStability", 74.6) == "75/100"
    assert format_value("debtToIncomeRatio", 0.3333) == "0.33"


def test_out_of_range_inputs_produce_a_warning_not_a_silent_extrapolation(lr_bundle):
    svc = PredictionService(lr_bundle, 0.15, 0.40)
    assert svc.predict(SAMPLE)["inputWarnings"] == []
    huge = {**SAMPLE, "monthlyIncome": 900000, "requestedAmount": 9_000_000}
    warnings = svc.predict(huge)["inputWarnings"]
    assert any("Monthly income" in w for w in warnings)

import numpy as np
import pandas as pd
import pytest

from app.dataset import TARGET, DatasetSpec, generate_dataset
from app.features import DERIVED_FEATURES, INPUT_FEATURES, MODEL_FEATURES, add_derived_features, feature_frame


def test_dataset_is_reproducible_for_a_seed_and_differs_across_seeds():
    a = generate_dataset(DatasetSpec(n_samples=500, seed=1))
    b = generate_dataset(DatasetSpec(n_samples=500, seed=1))
    c = generate_dataset(DatasetSpec(n_samples=500, seed=2))
    pd.testing.assert_frame_equal(a, b)
    assert not a.equals(c)


def test_dataset_shape_columns_and_types(dataset):
    assert len(dataset) == 3000
    assert list(dataset.columns) == INPUT_FEATURES + [TARGET]
    assert not dataset.isna().any().any()
    assert set(dataset[TARGET].unique()) == {0, 1}
    for col in ["monthlyIncome", "existingMonthlyObligations", "requestedAmount", "tenureMonths"]:
        assert pd.api.types.is_integer_dtype(dataset[col])


def test_values_are_in_the_ranges_the_backend_accepts(dataset):
    assert dataset["monthlyIncome"].between(8_000, 300_000).all()
    assert (dataset["existingMonthlyObligations"] >= 0).all()
    assert (dataset["existingMonthlyObligations"] <= dataset["monthlyIncome"] * 0.9 + 1).all()
    assert dataset["requestedAmount"].between(5_000, 1_000_000).all()
    for col in ["repaymentHistoryScore", "incomeStability", "cashFlowVariability"]:
        assert dataset[col].between(0, 100).all()


def test_default_rate_matches_target_and_is_imbalanced(dataset):
    assert abs(dataset[TARGET].mean() - 0.20) < 0.03


def test_labels_depend_on_features_in_the_documented_direction(dataset):
    d = add_derived_features(dataset)
    corr = d.corr(numeric_only=True)[TARGET]
    assert corr["projectedObligationRatio"] > 0.2
    assert corr["repaymentHistoryScore"] < -0.1
    assert corr["incomeStability"] < -0.05
    assert corr["cashFlowVariability"] > 0.05


def test_labels_are_noisy_not_a_deterministic_function(dataset):
    d = add_derived_features(dataset)
    low = d[d["projectedObligationRatio"] < 0.15]
    assert 0 < low[TARGET].mean() < 0.2  # low-risk borrowers still sometimes default
    assert d[d["projectedObligationRatio"] > 0.8][TARGET].mean() < 1.0


@pytest.mark.parametrize("kwargs", [{"n_samples": 10}, {"target_rate": 0.9}, {"target_rate": 0.0}])
def test_invalid_specs_are_rejected(kwargs):
    with pytest.raises(ValueError):
        generate_dataset(DatasetSpec(**kwargs))


def test_derived_features_are_computed_exactly():
    df = pd.DataFrame([{
        "monthlyIncome": 40000, "existingMonthlyObligations": 8000, "requestedAmount": 120000,
        "tenureMonths": 12, "repaymentHistoryScore": 70, "incomeStability": 60, "cashFlowVariability": 40,
    }])
    out = feature_frame(df).iloc[0]
    assert out["debtToIncomeRatio"] == pytest.approx(0.2)
    assert out["loanToAnnualIncomeRatio"] == pytest.approx(0.25)
    assert out["installmentToIncomeRatio"] == pytest.approx(0.25)  # 10,000 / 40,000
    assert out["projectedObligationRatio"] == pytest.approx(0.45)  # (8,000 + 10,000) / 40,000
    assert list(feature_frame(df).columns) == MODEL_FEATURES
    assert set(DERIVED_FEATURES).issubset(MODEL_FEATURES)


def test_feature_frame_requires_all_inputs_and_ignores_extras():
    with pytest.raises(ValueError, match="missing"):
        feature_frame(pd.DataFrame([{"monthlyIncome": 1}]))
    df = pd.DataFrame([{**dict.fromkeys(INPUT_FEATURES, 10.0), "tenureMonths": 5, "label": 1}])
    assert "label" not in feature_frame(df).columns

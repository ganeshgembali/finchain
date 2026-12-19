import json

import pytest
from fastapi.testclient import TestClient

from app.api import create_app
from app.config import Settings
from tests.conftest import AUTH, RISKY, SAMPLE, TOKEN, make_settings, service_client


def post(client, body, headers=AUTH):
    return client.post("/predict", json=body, headers=headers)


# ---------- health and auth ----------
def test_health_is_public_and_reports_model_state(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["data"] == {"status": "ok", "service": "udyamflow-ml", "modelLoaded": True}
    assert r.headers["x-request-id"] and r.json()["requestId"] == r.headers["x-request-id"]


def test_health_is_503_when_no_model_is_available(tmp_path):
    c = TestClient(create_app(make_settings(tmp_path)))
    r = c.get("/health")
    assert r.status_code == 503 and r.json()["data"]["modelLoaded"] is False
    p = post(c, SAMPLE)
    assert p.status_code == 503 and p.json()["error"]["code"] == "MODEL_NOT_LOADED"


@pytest.mark.parametrize("path,method", [("/predict", "post"), ("/model/info", "get"), ("/model/metrics", "get"), ("/model/feature-importance", "get")])
def test_protected_endpoints_require_the_service_token(client, path, method):
    kw = {"json": SAMPLE} if method == "post" else {}
    for headers in ({}, {"Authorization": "Bearer wrong-token-wrong-token"}, {"Authorization": TOKEN}, {"Authorization": f"Basic {TOKEN}"}):
        r = getattr(client, method)(path, headers=headers, **kw)
        assert r.status_code == 401, (path, headers)
        assert r.json()["error"]["code"] == "UNAUTHORIZED"
        assert TOKEN not in r.text


def test_inbound_request_id_is_echoed_only_when_well_formed(client):
    ok = client.get("/health", headers={"X-Request-Id": "req-12345678"})
    assert ok.headers["x-request-id"] == "req-12345678"
    bad = client.get("/health", headers={"X-Request-Id": "bad id<script>"})
    assert bad.headers["x-request-id"] != "bad id<script>"


# ---------- predict ----------
def test_predict_returns_probability_category_and_explanation(client):
    r = post(client, SAMPLE)
    assert r.status_code == 200
    body = r.json()
    assert body["success"] is True and body["message"]
    d = body["data"]
    assert set(d) == {"assessment", "inputFeatures", "derivedFeatures", "imputedFeatures", "explanation", "inputWarnings", "disclaimer"}
    assert d["assessment"]["riskCategory"] in {"LOW", "MEDIUM", "HIGH"}
    assert 0 <= d["assessment"]["defaultProbability"] <= 1
    assert d["explanation"]["topFactors"] and d["explanation"]["summary"]
    assert set(d["assessment"]["thresholds"]) == {"medium", "high"}


def test_predictions_are_deterministic_for_the_same_input(client):
    a = post(client, RISKY).json()["data"]
    b = post(client, RISKY).json()["data"]
    assert a["assessment"]["defaultProbability"] == b["assessment"]["defaultProbability"]
    assert a["explanation"]["topFactors"] == b["explanation"]["topFactors"]


def test_risky_borrower_scores_higher_than_safe_borrower(client):
    safe = post(client, SAMPLE).json()["data"]["assessment"]
    risky = post(client, RISKY).json()["data"]["assessment"]
    assert risky["defaultProbability"] > safe["defaultProbability"]
    assert (safe["riskCategory"], risky["riskCategory"]) == ("LOW", "HIGH")


def test_low_medium_high_through_the_api(lr_bundle):
    p = post(service_client(lr_bundle), SAMPLE).json()["data"]["assessment"]["defaultProbability"]
    assert post(service_client(lr_bundle, 0.15, 0.40), SAMPLE).json()["data"]["assessment"]["riskCategory"] == "LOW"
    assert post(service_client(lr_bundle, p / 2, p * 2), SAMPLE).json()["data"]["assessment"]["riskCategory"] == "MEDIUM"
    assert post(service_client(lr_bundle, 0.15, 0.40), RISKY).json()["data"]["assessment"]["riskCategory"] == "HIGH"


def test_predict_works_with_the_random_forest_explainer(rf_bundle):
    d = post(service_client(rf_bundle), RISKY).json()["data"]
    assert d["explanation"]["method"] == "SHAP TreeExplainer"
    assert d["explanation"]["contributionUnit"] == "probability"
    assert d["assessment"]["modelType"] == "random_forest"


def test_float_inputs_are_accepted(client):
    assert post(client, {**SAMPLE, "monthlyIncome": 45000.5, "repaymentHistoryScore": 81.5}).status_code == 200


# ---------- validation ----------
@pytest.mark.parametrize("field,value", [
    ("monthlyIncome", 0), ("monthlyIncome", -5), ("monthlyIncome", 999), ("monthlyIncome", 5_000_000),
    ("existingMonthlyObligations", -1), ("existingMonthlyObligations", 2_000_000),
    ("requestedAmount", 0), ("requestedAmount", -100), ("requestedAmount", 500), ("requestedAmount", 99_000_000),
    ("tenureMonths", 0), ("tenureMonths", -3), ("tenureMonths", 121), ("tenureMonths", 12.5),
    ("repaymentHistoryScore", -1), ("repaymentHistoryScore", 100.1),
    ("incomeStability", 101), ("cashFlowVariability", -0.1),
    ("monthlyIncome", "45000"), ("monthlyIncome", True), ("monthlyIncome", None), ("tenureMonths", "12"),
])
def test_invalid_values_are_rejected_with_400(client, field, value):
    r = post(client, {**SAMPLE, field: value})
    assert r.status_code == 400, (field, value)
    j = r.json()
    assert j["success"] is False and j["error"]["code"] == "VALIDATION_ERROR"
    assert any(d["path"] == field for d in j["error"]["details"])


@pytest.mark.parametrize("field", list(SAMPLE))
def test_each_missing_field_is_rejected(client, field):
    body = {k: v for k, v in SAMPLE.items() if k != field}
    r = post(client, body)
    assert r.status_code == 400
    assert any(d["path"] == field for d in r.json()["error"]["details"])


def test_unknown_and_arbitrary_fields_are_rejected(client):
    for extra in ({"modelPath": "/etc/passwd"}, {"feature": "x"}, {"defaultProbability": 0.01}, {"riskCategory": "LOW"}):
        r = post(client, {**SAMPLE, **extra})
        assert r.status_code == 400 and r.json()["error"]["code"] == "VALIDATION_ERROR"


def test_nan_and_infinity_are_rejected(client):
    for token in ("NaN", "Infinity", "-Infinity"):
        raw = json.dumps(SAMPLE).replace('"monthlyIncome": 45000', f'"monthlyIncome": {token}')
        r = client.post("/predict", content=raw, headers={**AUTH, "Content-Type": "application/json"})
        assert r.status_code == 400, token


def test_implausible_obligations_relative_to_income_are_rejected(client):
    r = post(client, {**SAMPLE, "monthlyIncome": 10000, "existingMonthlyObligations": 40000})
    assert r.status_code == 400
    assert "cannot exceed" in json.dumps(r.json())
    assert post(client, {**SAMPLE, "monthlyIncome": 10000, "existingMonthlyObligations": 30000}).status_code == 200


def test_malformed_and_wrong_shape_bodies_are_rejected(client):
    for content in ("{not json", "[]", "null", '"text"', ""):
        r = client.post("/predict", content=content, headers={**AUTH, "Content-Type": "application/json"})
        assert r.status_code == 400, content
        assert r.json()["error"]["code"] == "VALIDATION_ERROR"


def test_unknown_routes_and_methods_are_safe(client):
    assert client.get("/nope").status_code == 404
    assert client.get("/nope").json()["error"]["code"] == "NOT_FOUND"
    assert client.get("/predict", headers=AUTH).status_code == 405
    for hidden in ("/docs", "/redoc", "/openapi.json"):
        assert client.get(hidden).status_code == 404


def test_unexpected_failures_return_a_safe_500(lr_bundle, monkeypatch):
    c = service_client(lr_bundle)
    c = TestClient(c.app, raise_server_exceptions=False)

    def boom(*_a, **_k):
        raise RuntimeError("secret internal detail /srv/model.joblib")

    monkeypatch.setattr(c.app.state.service, "predict", boom)
    r = post(c, SAMPLE)
    assert r.status_code == 500
    assert r.json()["error"] == {"code": "INTERNAL_ERROR", "message": "Internal server error"}
    assert "secret" not in r.text and "joblib" not in r.text


# ---------- metadata, metrics, importance ----------
def test_model_info(client, trained):
    d = client.get("/model/info", headers=AUTH).json()["data"]
    meta = trained[1]
    assert d["modelVersion"] == meta["modelVersion"] and d["modelType"] == meta["modelType"]
    assert d["trainedAt"] == meta["trainedAt"]
    assert d["features"]["model"] and d["dataset"]["synthetic"] is True
    assert d["riskThresholds"] == {"medium": 0.15, "high": 0.40}
    assert "synthetic" in d["disclaimer"].lower()


def test_model_metrics_compare_both_models_and_explain_selection(client, trained):
    d = client.get("/model/metrics", headers=AUTH).json()["data"]
    meta = trained[1]
    assert set(d["validation"]) == set(d["test"]) == {"logistic_regression", "random_forest"}
    assert d["selection"]["selected"] == meta["modelType"] and d["selection"]["reason"]
    for model in d["test"].values():
        assert {"rocAuc", "prAuc", "brier", "calibration"} <= set(model["probability"])
        assert {"accuracy", "precision", "recall", "f1"} <= set(model["threshold"])
    assert d["test"][meta["modelType"]]["probability"]["rocAuc"] == meta["test"][meta["modelType"]]["probability"]["rocAuc"]


def test_feature_importance_endpoint(client):
    d = client.get("/model/feature-importance", headers=AUTH).json()["data"]
    assert d["method"].startswith("SHAP")
    assert len(d["importance"]) == 11
    assert d["importance"][0]["meanAbsShap"] >= d["importance"][-1]["meanAbsShap"]


def test_no_file_paths_secrets_or_training_data_are_exposed(client, trained):
    out_dir = str(trained[0])
    for path in ("/model/info", "/model/metrics", "/model/feature-importance", "/health"):
        text = client.get(path, headers=AUTH).text
        assert out_dir not in text and ".joblib" not in text and "/tmp" not in text
        assert TOKEN not in text and "modelSha256" not in text
    assert "background" not in client.get("/model/info", headers=AUTH).text


# ---------- configuration ----------
def test_settings_validation():
    with pytest.raises(Exception):
        Settings(_env_file=None, ML_SERVICE_TOKEN="short")
    with pytest.raises(Exception):
        Settings(_env_file=None, ML_SERVICE_TOKEN=TOKEN, RISK_MEDIUM_THRESHOLD=0.5, RISK_HIGH_THRESHOLD=0.4)
    s = Settings(_env_file=None, ML_SERVICE_TOKEN=TOKEN)
    assert (s.ML_SERVICE_PORT, s.RISK_MEDIUM_THRESHOLD, s.RISK_HIGH_THRESHOLD) == (8001, 0.15, 0.40)


# ---------- missing features (first-time borrowers) ----------
NO_HISTORY = {**SAMPLE, "repaymentHistoryScore": None, "incomeStability": None, "cashFlowVariability": None}


def test_null_history_features_are_imputed_with_training_medians(client, selected_bundle):
    r = post(client, NO_HISTORY)
    assert r.status_code == 200, r.text
    d = r.json()["data"]
    imputer = selected_bundle.pipeline.named_steps["prep"].named_steps["impute"]
    medians = dict(zip(imputer.feature_names_in_, imputer.statistics_))
    got = {f["feature"]: f for f in d["imputedFeatures"]}
    assert set(got) == {"repaymentHistoryScore", "incomeStability", "cashFlowVariability"}
    for name, f in got.items():
        assert f["imputedValue"] == pytest.approx(float(medians[name]))
        assert "training split" in f["source"]
    # Missing inputs are reported as null (never NaN in JSON) and not as range warnings.
    assert d["inputFeatures"]["repaymentHistoryScore"] is None
    assert d["inputFeatures"]["monthlyIncome"] == SAMPLE["monthlyIncome"]
    assert not any("Repayment history" in w for w in d["inputWarnings"])
    assert "NaN" not in r.text


def test_imputed_prediction_equals_prediction_with_median_values(client, selected_bundle):
    imputer = selected_bundle.pipeline.named_steps["prep"].named_steps["impute"]
    medians = dict(zip(imputer.feature_names_in_, imputer.statistics_))
    filled = {**NO_HISTORY, **{f: float(medians[f]) for f in ("repaymentHistoryScore", "incomeStability", "cashFlowVariability")}}
    p_null = post(client, NO_HISTORY).json()["data"]["assessment"]["defaultProbability"]
    p_filled = post(client, filled).json()["data"]["assessment"]["defaultProbability"]
    assert p_null == pytest.approx(p_filled, abs=1e-12)


def test_imputed_factors_are_flagged_and_use_the_imputed_value(client):
    d = post(client, NO_HISTORY).json()["data"]
    imputed = {f["feature"]: f["imputedValue"] for f in d["imputedFeatures"]}
    for factor in d["explanation"]["topFactors"]:
        assert factor["imputed"] == (factor["feature"] in imputed)
        if factor["imputed"]:
            assert factor["value"] == pytest.approx(imputed[factor["feature"]])
    assert all(f["imputed"] is False for f in post(client, SAMPLE).json()["data"]["explanation"]["topFactors"])
    assert post(client, SAMPLE).json()["data"]["imputedFeatures"] == []


def test_core_features_cannot_be_null_and_keys_are_still_required(client):
    for field in ("monthlyIncome", "existingMonthlyObligations", "requestedAmount", "tenureMonths"):
        assert post(client, {**NO_HISTORY, field: None}).status_code == 400, field
    body = {k: v for k, v in NO_HISTORY.items() if k != "incomeStability"}
    assert post(client, body).status_code == 400


def test_rf_explainer_handles_imputed_rows(rf_bundle):
    d = post(service_client(rf_bundle), NO_HISTORY).json()["data"]
    assert d["explanation"]["method"] == "SHAP TreeExplainer"
    assert len(d["imputedFeatures"]) == 3

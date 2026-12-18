import json

import numpy as np
import pandas as pd
import pytest
from sklearn.preprocessing import StandardScaler

from app.dataset import TARGET
from app.features import MODEL_FEATURES, feature_frame
from app.model_store import METADATA_FILE, MODEL_FILE, ModelLoadError, load_bundle, save_bundle
from app.training.evaluate import (
    best_threshold,
    expected_calibration_error,
    probability_metrics,
    risk_band_table,
    select_model,
    threshold_metrics,
)
from app.training.pipeline import FOREST, LOGISTIC, build_pipeline, param_grid
from app.training.train import split_dataset


# ---------- splitting and leakage ----------
def test_split_is_stratified_disjoint_and_complete(dataset):
    df = dataset.assign(rid=np.arange(len(dataset)))
    train, val, test = split_dataset(df, 7)
    ids = [set(x["rid"]) for x in (train, val, test)]
    assert not (ids[0] & ids[1]) and not (ids[0] & ids[2]) and not (ids[1] & ids[2])
    assert len(ids[0] | ids[1] | ids[2]) == len(df)
    assert (len(train), len(val), len(test)) == (1800, 600, 600)
    rate = df[TARGET].mean()
    for part in (train, val, test):
        assert abs(part[TARGET].mean() - rate) < 0.01


def test_split_is_reproducible(dataset):
    a = split_dataset(dataset, 7)[2]
    b = split_dataset(dataset, 7)[2]
    pd.testing.assert_frame_equal(a, b)


# ---------- preprocessing ----------
def test_logistic_pipeline_scales_with_training_statistics_only(dataset):
    train, _, test = split_dataset(dataset, 7)
    X_tr, X_te = feature_frame(train), feature_frame(test)
    pipe = build_pipeline(LOGISTIC).fit(X_tr, train[TARGET])
    scaler = pipe.named_steps["prep"].named_steps["scale"]
    assert isinstance(scaler, StandardScaler)
    np.testing.assert_allclose(scaler.mean_, X_tr.mean().to_numpy(), rtol=1e-9)
    assert not np.allclose(scaler.mean_, X_te.mean().to_numpy(), rtol=1e-9)  # test data was not used
    transformed = pipe[:-1].transform(X_tr)
    np.testing.assert_allclose(transformed.mean().to_numpy(), 0, atol=1e-8)
    np.testing.assert_allclose(transformed.std(ddof=0).to_numpy(), 1, atol=1e-8)
    assert list(transformed.columns) == MODEL_FEATURES


def test_forest_pipeline_has_no_scaler_and_imputes_missing_values(dataset):
    train, _, _ = split_dataset(dataset, 7)
    X = feature_frame(train)
    pipe = build_pipeline(FOREST).set_params(model__n_estimators=20).fit(X, train[TARGET])
    assert "scale" not in pipe.named_steps["prep"].named_steps
    broken = X.head(3).copy()
    broken.iloc[0, 0] = np.nan
    assert np.isfinite(pipe.predict_proba(broken)).all()


def test_unknown_model_name_is_rejected():
    with pytest.raises(ValueError):
        build_pipeline("xgboost")
    with pytest.raises(ValueError):
        param_grid("xgboost")


# ---------- both candidate models learn something real ----------
@pytest.mark.parametrize("name", [LOGISTIC, FOREST])
def test_candidate_models_beat_chance_on_held_out_data(dataset, name):
    train, val, _ = split_dataset(dataset, 7)
    pipe = build_pipeline(name)
    if name == FOREST:
        pipe.set_params(model__n_estimators=80, model__max_depth=6, model__min_samples_leaf=10)
    pipe.fit(feature_frame(train), train[TARGET])
    p = pipe.predict_proba(feature_frame(val))[:, 1]
    m = probability_metrics(val[TARGET].to_numpy(), p)
    assert m["rocAuc"] > 0.80
    assert m["prAuc"] > m["prevalence"] + 0.2
    assert m["brier"] < m["prevalence"] * (1 - m["prevalence"])  # beats predicting the base rate


# ---------- evaluation helpers ----------
def test_ece_is_zero_for_perfectly_calibrated_and_large_for_overconfident():
    y = np.array([0] * 80 + [1] * 20)
    assert expected_calibration_error(y, np.full(100, 0.2)) == pytest.approx(0.0, abs=1e-9)
    assert expected_calibration_error(y, np.full(100, 0.9)) == pytest.approx(0.7, abs=1e-9)


def test_threshold_metrics_match_hand_computation():
    y = np.array([1, 1, 0, 0, 1, 0])
    p = np.array([0.9, 0.4, 0.6, 0.1, 0.8, 0.2])
    m = threshold_metrics(y, p, 0.5)
    assert m["confusion"] == {"tn": 2, "fp": 1, "fn": 1, "tp": 2}
    assert m["accuracy"] == pytest.approx(4 / 6)
    assert m["precision"] == pytest.approx(2 / 3)
    assert m["recall"] == pytest.approx(2 / 3)
    assert m["f1"] == pytest.approx(2 / 3)


def test_best_threshold_separates_a_clean_problem():
    y = np.array([0] * 50 + [1] * 50)
    p = np.concatenate([np.linspace(0.0, 0.4, 50), np.linspace(0.6, 1.0, 50)])
    t = best_threshold(y, p)
    assert 0.4 < t <= 0.6
    assert threshold_metrics(y, p, t)["recall"] == 1.0


def test_risk_band_table_partitions_all_rows():
    y = np.array([0, 0, 1, 0, 1, 1])
    p = np.array([0.05, 0.10, 0.20, 0.30, 0.50, 0.90])
    t = risk_band_table(y, p, 0.15, 0.40)
    assert (t["LOW"]["count"], t["MEDIUM"]["count"], t["HIGH"]["count"]) == (2, 2, 2)
    assert t["LOW"]["observedDefaultRate"] == 0.0 and t["HIGH"]["observedDefaultRate"] == 1.0


def _val(pr, roc, recall, brier, ece):
    return {
        "probability": {"prAuc": pr, "rocAuc": roc, "brier": brier, "ece": ece},
        "threshold": {"recall": recall},
    }


def test_selection_uses_validation_metrics_and_does_not_default_to_random_forest():
    lr_better = {"logistic_regression": _val(0.8, 0.9, 0.9, 0.08, 0.02), "random_forest": _val(0.7, 0.8, 0.8, 0.10, 0.05)}
    rf_better = {"logistic_regression": _val(0.7, 0.8, 0.8, 0.10, 0.05), "random_forest": _val(0.8, 0.9, 0.9, 0.08, 0.02)}
    assert select_model(lr_better)["selected"] == "logistic_regression"
    assert select_model(rf_better)["selected"] == "random_forest"


def test_selection_penalises_poorly_calibrated_probabilities():
    # Discrimination gaps are within noise, but the forest's probabilities are far less reliable.
    v = {
        "logistic_regression": _val(0.78, 0.90, 0.85, 0.08, 0.01),
        "random_forest": _val(0.79, 0.91, 0.86, 0.12, 0.09),
    }
    r = select_model(v)
    assert r["selected"] == "logistic_regression"
    assert r["meanRank"]["logistic_regression"] < r["meanRank"]["random_forest"]


def test_selection_tie_goes_to_the_simpler_model():
    same = _val(0.8, 0.9, 0.9, 0.08, 0.02)
    assert select_model({"random_forest": same, "logistic_regression": same})["selected"] == "logistic_regression"


# ---------- the real training run ----------
def test_training_run_produces_metrics_for_both_models(trained):
    _, meta, _ = trained
    assert set(meta["candidates"]) == {"logistic_regression", "random_forest"}
    for split in ("validation", "test"):
        for name in meta["candidates"]:
            m = meta[split][name]
            for k in ("accuracy", "precision", "recall", "f1"):
                assert 0.0 <= m["threshold"][k] <= 1.0
            for k in ("rocAuc", "prAuc", "brier", "ece"):
                assert 0.0 <= m["probability"][k] <= 1.0
            assert m["probability"]["rocAuc"] > 0.75
            assert len(m["probability"]["calibration"]) >= 5
            c = m["threshold"]["confusion"]
            assert c["tn"] + c["fp"] + c["fn"] + c["tp"] == meta["dataset"]["splits"][split]["rows"]


def test_test_threshold_comes_from_validation(trained):
    _, meta, _ = trained
    for name in meta["candidates"]:
        assert meta["test"][name]["threshold"]["threshold"] == meta["validation"][name]["threshold"]["threshold"]


def test_selected_model_matches_validation_ranking(trained):
    _, meta, _ = trained
    again = select_model(meta["validation"])
    assert meta["selection"]["selected"] == again["selected"] == meta["modelType"]
    assert meta["modelVersion"].startswith(meta["modelType"])


def test_metadata_records_everything_needed_to_reproduce(trained):
    _, meta, _ = trained
    assert meta["dataset"]["synthetic"] is True
    assert meta["dataset"]["samples"] == 3000 and meta["dataset"]["seed"] == 7
    assert meta["features"]["model"] == MODEL_FEATURES
    assert meta["trainedAt"] and meta["modelSha256"]
    assert meta["dataset"]["labelGeneration"].startswith("z = intercept")
    assert set(meta["trainingRanges"]) == set(MODEL_FEATURES)
    assert meta["riskBands"]["testSplit"].keys() == {"LOW", "MEDIUM", "HIGH"}


def test_risk_bands_are_ordered_by_observed_default_rate(trained):
    bands = trained[1]["riskBands"]["testSplit"]
    assert bands["LOW"]["observedDefaultRate"] < bands["MEDIUM"]["observedDefaultRate"] < bands["HIGH"]["observedDefaultRate"]


def test_report_is_generated_from_the_run(trained):
    _, meta, report = trained
    text = report.read_text(encoding="utf-8")
    assert meta["modelVersion"] in text
    assert f"{meta['test'][meta['modelType']]['probability']['rocAuc']:.3f}" in text
    assert "Logistic Regression" in text and "Random Forest" in text


def _flatten(x, prefix=""):
    if isinstance(x, dict):
        return {k2: v for k, v in x.items() for k2, v in _flatten(v, f"{prefix}/{k}").items()}
    if isinstance(x, list):
        return {k: v for i, e in enumerate(x) for k, v in _flatten(e, f"{prefix}[{i}]").items()}
    return {prefix: x}


def test_training_is_deterministic(tmp_path):
    from app.training.train import run_training
    from datetime import datetime, timezone

    when = datetime(2025, 1, 1, tzinfo=timezone.utc)
    a = run_training(tmp_path / "a", samples=1200, seed=3, trained_at=when)
    b = run_training(tmp_path / "b", samples=1200, seed=3, trained_at=when)
    assert a["modelVersion"] == b["modelVersion"]
    assert _flatten(a["validation"]) == pytest.approx(_flatten(b["validation"]), rel=1e-9, abs=1e-12)
    assert _flatten(a["test"]) == pytest.approx(_flatten(b["test"]), rel=1e-9, abs=1e-12)


# ---------- persistence ----------
def test_saved_model_loads_and_predicts_identically(trained, dataset):
    out, meta, _ = trained
    bundle = load_bundle(out)
    assert bundle.model_type == meta["modelType"]
    assert bundle.feature_names == MODEL_FEATURES
    assert bundle.metadata["modelVersion"] == meta["modelVersion"]
    X = feature_frame(dataset.head(20))
    p1 = bundle.pipeline.predict_proba(X)[:, 1]
    p2 = load_bundle(out).pipeline.predict_proba(X)[:, 1]
    np.testing.assert_allclose(p1, p2)
    assert ((p1 >= 0) & (p1 <= 1)).all()


def test_loading_rejects_missing_tampered_or_mismatched_artifacts(trained, tmp_path):
    out, _, _ = trained
    with pytest.raises(ModelLoadError, match="not found"):
        load_bundle(tmp_path / "nothing-here")

    import shutil
    copy = tmp_path / "copy"
    shutil.copytree(out, copy)
    (copy / MODEL_FILE).write_bytes((copy / MODEL_FILE).read_bytes() + b"x")
    with pytest.raises(ModelLoadError, match="checksum"):
        load_bundle(copy)

    copy2 = tmp_path / "copy2"
    shutil.copytree(out, copy2)
    (copy2 / METADATA_FILE).write_text("{not json", encoding="utf-8")
    with pytest.raises(ModelLoadError, match="JSON"):
        load_bundle(copy2)

    copy3 = tmp_path / "copy3"
    shutil.copytree(out, copy3)
    meta = json.loads((copy3 / METADATA_FILE).read_text())
    meta["features"]["model"] = ["other"]
    (copy3 / METADATA_FILE).write_text(json.dumps(meta))
    with pytest.raises(ModelLoadError, match="feature list"):
        load_bundle(copy3)


def test_ties_within_tolerance_are_not_decided_by_noise():
    # Gaps are all below the tolerances, so ranks tie and the simpler model wins.
    v = {
        "logistic_regression": _val(0.700, 0.880, 0.80, 0.0970, 0.020),
        "random_forest": _val(0.705, 0.885, 0.81, 0.0955, 0.015),
    }
    r = select_model(v)
    assert r["meanRank"]["logistic_regression"] == r["meanRank"]["random_forest"] == 1.5
    assert r["selected"] == "logistic_regression"

"""Train, compare and persist the risk model.

    python -m app.training.train [--samples 6000] [--seed 42] [--out artifacts] [--report ../../docs/ml-model-report.md]

Data handling (no leakage):
  - One synthetic dataset is split once into stratified train (60%), validation (20%), test (20%).
  - Preprocessing lives inside each sklearn Pipeline, so scalers/imputers are fitted on training
    folds only. Hyper-parameters are tuned with stratified 5-fold CV on the training split.
  - The decision threshold and the model choice use the validation split only.
  - The test split is evaluated once, after the model has been chosen, and never used to choose anything.
  - The saved model is fitted on the training split only, so the tested model is the shipped model.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import platform
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import shap
import sklearn
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split

from ..config import DEFAULT_HIGH_THRESHOLD, DEFAULT_MEDIUM_THRESHOLD, ML_ROOT
from ..dataset import LATENT_FORMULA, TARGET, DatasetSpec, generate_dataset
from ..explain import RiskExplainer
from ..features import FEATURE_LABELS, INPUT_FEATURES, MODEL_FEATURES, feature_frame
from ..model_store import ModelBundle, save_bundle
from .evaluate import (
    best_threshold,
    probability_metrics,
    risk_band_table,
    select_model,
    threshold_metrics,
)
from .pipeline import FOREST, LOGISTIC, SEED, build_pipeline, param_grid
from .report import render_report

CANDIDATES = [LOGISTIC, FOREST]
BACKGROUND_ROWS = 200
IMPORTANCE_ROWS = 1000


def split_dataset(df: pd.DataFrame, seed: int = SEED) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Stratified 60/20/20 split on the target."""
    train_val, test = train_test_split(df, test_size=0.20, stratify=df[TARGET], random_state=seed)
    train, val = train_test_split(train_val, test_size=0.25, stratify=train_val[TARGET], random_state=seed)
    return train.reset_index(drop=True), val.reset_index(drop=True), test.reset_index(drop=True)


def _xy(df: pd.DataFrame) -> tuple[pd.DataFrame, np.ndarray]:
    return feature_frame(df), df[TARGET].to_numpy()


def tune(name: str, X: pd.DataFrame, y: np.ndarray, seed: int = SEED) -> GridSearchCV:
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=seed)
    search = GridSearchCV(
        build_pipeline(name), param_grid(name), scoring="average_precision", cv=cv, n_jobs=-1, refit=True
    )
    return search.fit(X, y)


def _clean_params(params: dict[str, Any]) -> dict[str, Any]:
    return {k.replace("model__", ""): v for k, v in params.items()}


def run_training(
    out_dir: Path,
    samples: int = 6000,
    seed: int = SEED,
    report_path: Path | None = None,
    trained_at: datetime | None = None,
) -> dict[str, Any]:
    trained_at = trained_at or datetime.now(timezone.utc)
    spec = DatasetSpec(n_samples=samples, seed=seed)
    data = generate_dataset(spec)
    train, val, test = split_dataset(data, seed)
    X_tr, y_tr = _xy(train)
    X_va, y_va = _xy(val)
    X_te, y_te = _xy(test)

    fitted: dict[str, Any] = {}
    cv_info: dict[str, Any] = {}
    validation: dict[str, dict[str, Any]] = {}
    for name in CANDIDATES:
        search = tune(name, X_tr, y_tr, seed)
        pipe = search.best_estimator_
        p_val = pipe.predict_proba(X_va)[:, 1]
        thr = best_threshold(y_va, p_val)
        validation[name] = {
            "probability": probability_metrics(y_va, p_val),
            "threshold": threshold_metrics(y_va, p_val, thr),
            "atDefault0.5": threshold_metrics(y_va, p_val, 0.5),
        }
        cv_info[name] = {
            "cvPrAuc": float(search.best_score_),
            "cvFolds": 5,
            "bestParams": _clean_params(search.best_params_),
            "gridSize": int(len(search.cv_results_["params"])),
        }
        fitted[name] = pipe

    selection = select_model(validation)
    chosen = selection["selected"]

    # Final, single evaluation on the untouched test split (both models are reported).
    test_metrics: dict[str, dict[str, Any]] = {}
    for name in CANDIDATES:
        p_te = fitted[name].predict_proba(X_te)[:, 1]
        thr = validation[name]["threshold"]["threshold"]  # threshold fixed on validation
        test_metrics[name] = {
            "probability": probability_metrics(y_te, p_te),
            "threshold": threshold_metrics(y_te, p_te, thr),
            "atDefault0.5": threshold_metrics(y_te, p_te, 0.5),
        }
    p_te_chosen = fitted[chosen].predict_proba(X_te)[:, 1]
    bands = risk_band_table(y_te, p_te_chosen, DEFAULT_MEDIUM_THRESHOLD, DEFAULT_HIGH_THRESHOLD)

    background = X_tr.sample(n=min(BACKGROUND_ROWS, len(X_tr)), random_state=seed).reset_index(drop=True)
    version_hash = hashlib.sha256(
        json.dumps([chosen, cv_info[chosen]["bestParams"], samples, seed, sklearn.__version__], default=str).encode()
    ).hexdigest()[:8]
    version = f"{chosen}-{trained_at:%Y%m%d}-{version_hash}"

    bundle = ModelBundle(fitted[chosen], chosen, MODEL_FEATURES, background, {})
    importance = RiskExplainer(bundle).global_importance(X_va.head(IMPORTANCE_ROWS))
    for row in importance:
        row["label"] = FEATURE_LABELS[str(row["feature"])]

    metadata: dict[str, Any] = {
        "modelVersion": version,
        "modelType": chosen,
        "trainedAt": trained_at.isoformat(timespec="seconds"),
        "explainability": "SHAP LinearExplainer" if chosen == LOGISTIC else "SHAP TreeExplainer",
        "features": {"input": INPUT_FEATURES, "model": MODEL_FEATURES, "labels": FEATURE_LABELS},
        "trainingRanges": {
            f: {"min": float(X_tr[f].min()), "max": float(X_tr[f].max())} for f in MODEL_FEATURES
        },
        "dataset": {
            "synthetic": True,
            "samples": int(len(data)),
            "seed": seed,
            "targetDefaultRate": spec.target_rate,
            "observedDefaultRate": float(data[TARGET].mean()),
            "labelGeneration": LATENT_FORMULA,
            "splits": {
                "train": {"rows": len(train), "defaultRate": float(train[TARGET].mean())},
                "validation": {"rows": len(val), "defaultRate": float(val[TARGET].mean())},
                "test": {"rows": len(test), "defaultRate": float(test[TARGET].mean())},
            },
        },
        "candidates": cv_info,
        "validation": validation,
        "test": test_metrics,
        "selection": selection,
        "riskBands": {
            "mediumThreshold": DEFAULT_MEDIUM_THRESHOLD,
            "highThreshold": DEFAULT_HIGH_THRESHOLD,
            "testSplit": bands,
        },
        "globalImportance": importance,
        "environment": {
            "python": platform.python_version(),
            "scikit-learn": sklearn.__version__,
            "shap": shap.__version__,
            "numpy": np.__version__,
            "pandas": pd.__version__,
        },
        "disclaimer": (
            "Trained on synthetic data whose labels come from a hand-written formula. "
            "Demonstration only; not a credit decision."
        ),
    }

    metadata = save_bundle(out_dir, fitted[chosen], chosen, MODEL_FEATURES, background, metadata)
    data.to_csv(out_dir / "synthetic_dataset.csv", index=False)
    if report_path is not None:
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(render_report(metadata), encoding="utf-8")
    return metadata


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--samples", type=int, default=6000)
    ap.add_argument("--seed", type=int, default=SEED)
    ap.add_argument("--out", type=Path, default=ML_ROOT / "artifacts")
    ap.add_argument("--report", type=Path, default=ML_ROOT.parent.parent / "docs" / "ml-model-report.md")
    ap.add_argument("--no-report", action="store_true")
    args = ap.parse_args(argv)
    md = run_training(args.out, args.samples, args.seed, None if args.no_report else args.report)
    sel = md["selection"]
    print(f"model version : {md['modelVersion']}")
    for name in CANDIDATES:
        v, t = md["validation"][name], md["test"][name]
        print(
            f"{name:20s} val PR-AUC {v['probability']['prAuc']:.3f} ROC-AUC {v['probability']['rocAuc']:.3f} "
            f"Brier {v['probability']['brier']:.4f} | test PR-AUC {t['probability']['prAuc']:.3f}"
        )
    print(f"selected      : {sel['selected']}\nreason        : {sel['reason']}")
    print(f"artifacts     : {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

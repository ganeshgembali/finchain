"""Shared fixtures. Training runs once per session on a smaller synthetic dataset."""
from __future__ import annotations

import warnings
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.api import create_app
from app.config import Settings
from app.dataset import TARGET, DatasetSpec, generate_dataset
from app.features import MODEL_FEATURES, feature_frame
from app.model_store import ModelBundle, load_bundle, save_bundle
from app.service import PredictionService
from app.training.pipeline import FOREST, LOGISTIC, build_pipeline
from app.training.train import run_training, split_dataset

warnings.filterwarnings("ignore")

TOKEN = "unit-test-token-0123456789"
AUTH = {"Authorization": f"Bearer {TOKEN}"}

SAMPLE = {
    "monthlyIncome": 45000,
    "existingMonthlyObligations": 5000,
    "requestedAmount": 100000,
    "tenureMonths": 12,
    "repaymentHistoryScore": 82,
    "incomeStability": 75,
    "cashFlowVariability": 30,
}
RISKY = {
    "monthlyIncome": 15000,
    "existingMonthlyObligations": 9000,
    "requestedAmount": 500000,
    "tenureMonths": 6,
    "repaymentHistoryScore": 20,
    "incomeStability": 15,
    "cashFlowVariability": 90,
}


def make_settings(artifacts: Path | str = "artifacts", **kw) -> Settings:
    return Settings(_env_file=None, ML_SERVICE_TOKEN=TOKEN, ML_ARTIFACTS_DIR=str(artifacts), **kw)


@pytest.fixture(scope="session")
def dataset():
    return generate_dataset(DatasetSpec(n_samples=3000, seed=7))


@pytest.fixture(scope="session")
def trained(tmp_path_factory):
    """Full training run (grid search, comparison, selection, persistence). Returns (dir, metadata)."""
    out = tmp_path_factory.mktemp("artifacts")
    report = out / "report.md"
    meta = run_training(out, samples=3000, seed=7, report_path=report)
    return out, meta, report


@pytest.fixture(scope="session")
def selected_bundle(trained) -> ModelBundle:
    return load_bundle(trained[0])


def _quick_bundle(name: str, dataset, tmp_path_factory) -> ModelBundle:
    train, _, _ = split_dataset(dataset, 7)
    X = feature_frame(train)
    pipe = build_pipeline(name)
    if name == FOREST:
        pipe.set_params(model__n_estimators=60, model__max_depth=5, model__min_samples_leaf=10)
    pipe.fit(X, train[TARGET])
    out = tmp_path_factory.mktemp(f"bundle_{name}")
    meta = {
        "modelVersion": f"{name}-test",
        "modelType": name,
        "trainedAt": "2025-01-01T00:00:00+00:00",
        "features": {"input": [], "model": MODEL_FEATURES, "labels": {}},
        "trainingRanges": {f: {"min": float(X[f].min()), "max": float(X[f].max())} for f in MODEL_FEATURES},
    }
    save_bundle(out, pipe, name, MODEL_FEATURES, X.sample(100, random_state=1).reset_index(drop=True), meta)
    return load_bundle(out)


@pytest.fixture(scope="session")
def lr_bundle(dataset, tmp_path_factory):
    return _quick_bundle(LOGISTIC, dataset, tmp_path_factory)


@pytest.fixture(scope="session")
def rf_bundle(dataset, tmp_path_factory):
    return _quick_bundle(FOREST, dataset, tmp_path_factory)


@pytest.fixture(scope="session")
def client(trained):
    """API client backed by the model that real training selected."""
    app = create_app(make_settings(trained[0]))
    with TestClient(app) as c:
        yield c


def service_client(bundle: ModelBundle, medium: float = 0.15, high: float = 0.40) -> TestClient:
    svc = PredictionService(bundle, medium, high)
    return TestClient(create_app(make_settings(), service=svc))

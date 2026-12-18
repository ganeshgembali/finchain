"""Saving and loading the trained model bundle.

Files in the artifacts directory:
  model.joblib   fitted sklearn Pipeline + background sample used by SHAP
  metadata.json  version, training date, features, metrics, SHA-256 of model.joblib

joblib files are pickles, so loading executes code. The loader checks the SHA-256 recorded in
metadata.json before loading, and artifacts must only come from your own training runs.
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from sklearn.pipeline import Pipeline

MODEL_FILE = "model.joblib"
METADATA_FILE = "metadata.json"


class ModelLoadError(RuntimeError):
    pass


@dataclass
class ModelBundle:
    pipeline: Pipeline
    model_type: str
    feature_names: list[str]
    background: pd.DataFrame  # sample of training rows (model features), for SHAP
    metadata: dict[str, Any]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def save_bundle(directory: Path, pipeline: Pipeline, model_type: str, feature_names: list[str],
                background: pd.DataFrame, metadata: dict[str, Any]) -> dict[str, Any]:
    directory.mkdir(parents=True, exist_ok=True)
    model_path = directory / MODEL_FILE
    joblib.dump(
        {"pipeline": pipeline, "model_type": model_type, "feature_names": feature_names, "background": background},
        model_path,
        compress=3,
    )
    metadata = {**metadata, "modelSha256": sha256_file(model_path)}
    (directory / METADATA_FILE).write_text(json.dumps(metadata, indent=2, sort_keys=True), encoding="utf-8")
    return metadata


def load_bundle(directory: Path) -> ModelBundle:
    model_path, meta_path = directory / MODEL_FILE, directory / METADATA_FILE
    if not model_path.is_file() or not meta_path.is_file():
        raise ModelLoadError("model artifacts not found; run `python -m app.training.train` first")
    try:
        metadata = json.loads(meta_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ModelLoadError("metadata.json is not valid JSON") from exc
    if metadata.get("modelSha256") != sha256_file(model_path):
        raise ModelLoadError("model.joblib does not match the checksum in metadata.json")
    raw = joblib.load(model_path)
    if raw["feature_names"] != metadata.get("features", {}).get("model"):
        raise ModelLoadError("feature list in model and metadata differ")
    return ModelBundle(raw["pipeline"], raw["model_type"], list(raw["feature_names"]), raw["background"], metadata)

"""SHAP explanations for the default-risk class (class 1 = "defaulted").

Output spaces:
  logistic_regression -> LinearExplainer, contributions are in log-odds of default.
  random_forest       -> TreeExplainer, contributions are in probability of default.
For both, base_value + sum(contributions) equals the model output for that borrower
(log-odds, or probability). Positive contribution = pushes risk up.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd
import shap

from .model_store import ModelBundle
from .training.pipeline import FOREST, LOGISTIC

ADDITIVITY_TOLERANCE = 1e-3


class ExplanationError(RuntimeError):
    pass


def _positive_class(values, n_rows: int, n_features: int) -> np.ndarray:
    """Normalise SHAP output to shape (n_rows, n_features) for the positive class.

    Depending on the shap version and explainer, a binary classifier yields a list of two
    arrays, a (rows, features, 2) array, or a (rows, features) array already for one class.
    """
    if isinstance(values, list):
        arr = np.asarray(values[1])
    else:
        arr = np.asarray(values)
        if arr.ndim == 3:
            arr = arr[:, :, 1]
    if arr.shape != (n_rows, n_features):
        raise ExplanationError(f"unexpected SHAP output shape {arr.shape}")
    return arr


def _positive_base(expected) -> float:
    arr = np.atleast_1d(np.asarray(expected, dtype=float))
    return float(arr[1] if arr.size > 1 else arr[0])


@dataclass
class Explanation:
    base_value: float
    contributions: dict[str, float]
    output_space: str  # "log-odds" or "probability"
    method: str


class RiskExplainer:
    def __init__(self, bundle: ModelBundle):
        self.bundle = bundle
        self.features = bundle.feature_names
        self.prep = bundle.pipeline[:-1]
        self.model = bundle.pipeline[-1]
        background = self.prep.transform(bundle.background)
        if bundle.model_type == LOGISTIC:
            self.method, self.output_space = "SHAP LinearExplainer", "log-odds"
            self.explainer = shap.LinearExplainer(self.model, background)
        elif bundle.model_type == FOREST:
            self.method, self.output_space = "SHAP TreeExplainer", "probability"
            self.explainer = shap.TreeExplainer(self.model)
        else:
            raise ExplanationError(f"no explainer for model type {bundle.model_type!r}")

    def _model_output(self, transformed: pd.DataFrame) -> np.ndarray:
        if self.output_space == "log-odds":
            return self.model.decision_function(transformed)
        return self.model.predict_proba(transformed)[:, 1]

    def explain_frame(self, X: pd.DataFrame) -> tuple[float, np.ndarray, np.ndarray]:
        """Return (base_value, contributions[n, f], model_output[n]) and verify additivity."""
        transformed = self.prep.transform(X[self.features])
        values = _positive_class(self.explainer.shap_values(transformed), len(X), len(self.features))
        base = _positive_base(self.explainer.expected_value)
        output = self._model_output(transformed)
        gap = np.abs(base + values.sum(axis=1) - output).max()
        if gap > ADDITIVITY_TOLERANCE:
            raise ExplanationError(f"SHAP values do not add up to the model output (gap {gap:.4g})")
        return base, values, output

    def explain(self, X: pd.DataFrame) -> Explanation:
        base, values, _ = self.explain_frame(X.iloc[[0]])
        return Explanation(
            base_value=base,
            contributions={f: float(v) for f, v in zip(self.features, values[0])},
            output_space=self.output_space,
            method=self.method,
        )

    def global_importance(self, X: pd.DataFrame) -> list[dict[str, float | str]]:
        """Mean |SHAP| per feature over `X`, sorted descending."""
        _, values, _ = self.explain_frame(X)
        mean_abs = np.abs(values).mean(axis=0)
        total = float(mean_abs.sum()) or 1.0
        rows = [
            {"feature": f, "meanAbsShap": float(m), "share": float(m / total)}
            for f, m in zip(self.features, mean_abs)
        ]
        return sorted(rows, key=lambda r: r["meanAbsShap"], reverse=True)

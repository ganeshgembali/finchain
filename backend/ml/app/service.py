"""Prediction service: turns validated inputs into a probability, a risk band and an explanation."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import pandas as pd

from .explain import RiskExplainer
from .features import (
    DERIVED_FEATURES,
    FEATURE_KIND,
    FEATURE_LABELS,
    INPUT_FEATURES,
    MODEL_FEATURES,
    feature_frame,
)
from .model_store import ModelBundle

DISCLAIMER = (
    "Statistical estimate from a demonstration model trained on synthetic data. "
    "It is not a credit decision. A human lender decides whether to approve or reject the loan."
)
TOP_FACTORS = 5
IMPUTATION_SOURCE = "SimpleImputer(strategy='median') fitted on the training split (part of the model pipeline)"


def classify_risk(probability: float, medium: float, high: float) -> str:
    """LOW below `medium`, MEDIUM from `medium` up to (not including) `high`, HIGH from `high`."""
    if probability >= high:
        return "HIGH"
    if probability >= medium:
        return "MEDIUM"
    return "LOW"


def format_value(feature: str, value: float) -> str:
    kind = FEATURE_KIND[feature]
    if kind == "money":
        return f"₹{value:,.0f}"
    if kind == "int":
        return f"{value:.0f}"
    if kind == "score":
        return f"{value:.0f}/100"
    return f"{value:.2f}"


def _factor_text(f: dict[str, Any]) -> str:
    text = f"{f['label']} ({format_value(f['feature'], f['value'])}"
    return text + (", imputed)" if f.get("imputed") else ")")


def build_summary(probability: float, category: str, factors: list[dict[str, Any]]) -> str:
    """Plain-English text assembled from the real SHAP-ranked factors (nothing is hard-coded per borrower)."""
    up = [f for f in factors if f["direction"] == "INCREASES_RISK"]
    down = [f for f in factors if f["direction"] == "DECREASES_RISK"]
    parts = [f"The model estimates a {probability * 100:.1f}% chance of default, which is {category} risk."]
    if up:
        parts.append(
            "Factors that raised the estimate: "
            + "; ".join(_factor_text(f) for f in up)
            + "."
        )
    if down:
        parts.append(
            "Factors that lowered it: "
            + "; ".join(_factor_text(f) for f in down)
            + "."
        )
    parts.append("This is an estimate from synthetic training data, not a decision.")
    return " ".join(parts)


class PredictionService:
    def __init__(self, bundle: ModelBundle, medium: float, high: float):
        if not 0 < medium < high < 1:
            raise ValueError("thresholds must satisfy 0 < medium < high < 1")
        self.bundle = bundle
        self.medium, self.high = medium, high
        self.explainer = RiskExplainer(bundle)
        self.ranges: dict[str, dict[str, float]] = bundle.metadata.get("trainingRanges", {})
        self.imputer_values = self._imputer_values(bundle)

    @staticmethod
    def _imputer_values(bundle: ModelBundle) -> dict[str, float]:
        """Training-derived fill values from the fitted imputer inside the pipeline."""
        try:
            imputer = bundle.pipeline.named_steps["prep"].named_steps["impute"]
            return {str(f): float(v) for f, v in zip(imputer.feature_names_in_, imputer.statistics_)}
        except (KeyError, AttributeError):
            return {}

    @property
    def model_version(self) -> str:
        return str(self.bundle.metadata["modelVersion"])

    def _warnings(self, row: pd.Series) -> list[str]:
        out = []
        for f in MODEL_FEATURES:
            r = self.ranges.get(f)
            if pd.isna(row[f]):
                continue  # imputed, reported separately
            if r and not (r["min"] <= row[f] <= r["max"]):
                out.append(
                    f"{FEATURE_LABELS[f]} ({format_value(f, float(row[f]))}) is outside the range seen in "
                    "training; the estimate is less reliable."
                )
        return out

    def predict(self, inputs: dict[str, float | None]) -> dict[str, Any]:
        X = feature_frame(pd.DataFrame([inputs]))
        missing = [f for f in MODEL_FEATURES if pd.isna(X.iloc[0][f])]
        if any(f not in self.imputer_values for f in missing):
            raise ValueError("model pipeline has no imputer for a missing feature")
        probability = float(self.bundle.pipeline.predict_proba(X)[0, 1])
        explanation = self.explainer.explain(X)
        row = X.iloc[0]

        # The value the model actually used: the imputed one for missing features.
        used = {f: (self.imputer_values[f] if f in missing else float(row[f])) for f in MODEL_FEATURES}
        ranked = sorted(explanation.contributions.items(), key=lambda kv: abs(kv[1]), reverse=True)
        factors = [
            {
                "feature": f,
                "label": FEATURE_LABELS[f],
                "value": used[f],
                "contribution": float(c),
                "direction": "INCREASES_RISK" if c > 0 else "DECREASES_RISK",
                "imputed": f in missing,
            }
            for f, c in ranked[:TOP_FACTORS]
            if c != 0
        ]
        category = classify_risk(probability, self.medium, self.high)
        return {
            "assessment": {
                "defaultProbability": probability,
                "riskCategory": category,
                "thresholds": {"medium": self.medium, "high": self.high},
                "modelVersion": self.model_version,
                "modelType": self.bundle.model_type,
                "predictedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            },
            "inputFeatures": {f: (None if f in missing else float(row[f])) for f in INPUT_FEATURES},
            "derivedFeatures": {f: float(row[f]) for f in DERIVED_FEATURES},
            "imputedFeatures": [
                {
                    "feature": f,
                    "label": FEATURE_LABELS[f],
                    "imputedValue": self.imputer_values[f],
                    "source": IMPUTATION_SOURCE,
                }
                for f in missing
            ],
            "explanation": {
                "method": explanation.method,
                "contributionUnit": explanation.output_space,
                "baseValue": explanation.base_value,
                "topFactors": factors,
                "summary": build_summary(probability, category, factors),
            },
            "inputWarnings": self._warnings(row),
            "disclaimer": DISCLAIMER,
        }

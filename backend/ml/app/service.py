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


def build_summary(probability: float, category: str, factors: list[dict[str, Any]]) -> str:
    """Plain-English text assembled from the real SHAP-ranked factors (nothing is hard-coded per borrower)."""
    up = [f for f in factors if f["direction"] == "INCREASES_RISK"]
    down = [f for f in factors if f["direction"] == "DECREASES_RISK"]
    parts = [f"The model estimates a {probability * 100:.1f}% chance of default, which is {category} risk."]
    if up:
        parts.append(
            "Factors that raised the estimate: "
            + "; ".join(f"{f['label']} ({format_value(f['feature'], f['value'])})" for f in up)
            + "."
        )
    if down:
        parts.append(
            "Factors that lowered it: "
            + "; ".join(f"{f['label']} ({format_value(f['feature'], f['value'])})" for f in down)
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

    @property
    def model_version(self) -> str:
        return str(self.bundle.metadata["modelVersion"])

    def _warnings(self, row: pd.Series) -> list[str]:
        out = []
        for f in MODEL_FEATURES:
            r = self.ranges.get(f)
            if r and not (r["min"] <= row[f] <= r["max"]):
                out.append(
                    f"{FEATURE_LABELS[f]} ({format_value(f, float(row[f]))}) is outside the range seen in "
                    "training; the estimate is less reliable."
                )
        return out

    def predict(self, inputs: dict[str, float]) -> dict[str, Any]:
        X = feature_frame(pd.DataFrame([inputs]))
        probability = float(self.bundle.pipeline.predict_proba(X)[0, 1])
        explanation = self.explainer.explain(X)
        row = X.iloc[0]

        ranked = sorted(explanation.contributions.items(), key=lambda kv: abs(kv[1]), reverse=True)
        factors = [
            {
                "feature": f,
                "label": FEATURE_LABELS[f],
                "value": float(row[f]),
                "contribution": float(c),
                "direction": "INCREASES_RISK" if c > 0 else "DECREASES_RISK",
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
            "inputFeatures": {f: float(row[f]) for f in INPUT_FEATURES},
            "derivedFeatures": {f: float(row[f]) for f in DERIVED_FEATURES},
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

"""Metrics, thresholding, calibration and model-selection helpers (no I/O)."""
from __future__ import annotations

from typing import Any

import numpy as np
from sklearn.calibration import calibration_curve
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
)

F_BETA = 2.0  # recall is weighted twice as much as precision when picking a decision threshold


def expected_calibration_error(y: np.ndarray, p: np.ndarray, bins: int = 10) -> float:
    """Equal-width ECE: weighted mean |observed rate - mean prediction| across bins."""
    edges = np.linspace(0.0, 1.0, bins + 1)
    idx = np.clip(np.digitize(p, edges[1:-1]), 0, bins - 1)
    ece = 0.0
    for b in range(bins):
        mask = idx == b
        if mask.any():
            ece += mask.mean() * abs(float(y[mask].mean()) - float(p[mask].mean()))
    return float(ece)


def calibration_table(y: np.ndarray, p: np.ndarray, bins: int = 10) -> list[dict[str, float]]:
    frac_pos, mean_pred = calibration_curve(y, p, n_bins=bins, strategy="quantile")
    return [
        {"meanPredicted": round(float(m), 4), "observedRate": round(float(f), 4)}
        for m, f in zip(mean_pred, frac_pos)
    ]


def probability_metrics(y: np.ndarray, p: np.ndarray) -> dict[str, Any]:
    return {
        "rocAuc": float(roc_auc_score(y, p)),
        "prAuc": float(average_precision_score(y, p)),
        "brier": float(brier_score_loss(y, p)),
        "ece": expected_calibration_error(y, p),
        "calibration": calibration_table(y, p),
        "prevalence": float(np.mean(y)),
    }


def threshold_metrics(y: np.ndarray, p: np.ndarray, threshold: float) -> dict[str, Any]:
    pred = (p >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return {
        "threshold": float(threshold),
        "accuracy": float(accuracy_score(y, pred)),
        "precision": float(precision_score(y, pred, zero_division=0)),
        "recall": float(recall_score(y, pred, zero_division=0)),
        "f1": float(f1_score(y, pred, zero_division=0)),
        "confusion": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


def best_threshold(y: np.ndarray, p: np.ndarray, beta: float = F_BETA) -> float:
    """Threshold maximising F-beta. Chosen on validation data only."""
    precision, recall, thresholds = precision_recall_curve(y, p)
    precision, recall = precision[:-1], recall[:-1]
    denom = beta**2 * precision + recall
    fbeta = np.divide((1 + beta**2) * precision * recall, denom, out=np.zeros_like(denom), where=denom > 0)
    return float(thresholds[int(np.argmax(fbeta))])


def risk_band_table(y: np.ndarray, p: np.ndarray, medium: float, high: float) -> dict[str, dict[str, float]]:
    bands = {
        "LOW": p < medium,
        "MEDIUM": (p >= medium) & (p < high),
        "HIGH": p >= high,
    }
    out: dict[str, dict[str, float]] = {}
    for name, mask in bands.items():
        n = int(mask.sum())
        out[name] = {
            "count": n,
            "share": round(n / len(p), 4),
            "observedDefaultRate": round(float(y[mask].mean()), 4) if n else float("nan"),
        }
    return out


def _ranks(values: dict[str, float], higher_is_better: bool, tolerance: float) -> dict[str, float]:
    """Rank candidates; values within `tolerance` of the group leader are treated as tied
    (validation sets are small, so tiny gaps are sampling noise, not real differences)."""
    ordered = sorted(values, key=lambda n: values[n], reverse=higher_is_better)
    groups: list[list[str]] = []
    for n in ordered:
        if groups and abs(values[groups[-1][0]] - values[n]) <= tolerance + 1e-9:
            groups[-1].append(n)
        else:
            groups.append([n])
    ranks: dict[str, float] = {}
    position = 1
    for g in groups:
        avg = position + (len(g) - 1) / 2
        for n in g:
            ranks[n] = avg
        position += len(g)
    return ranks


SELECTION_CRITERIA: list[tuple[str, str, bool, float]] = [
    # (metric key, where it lives, higher is better, tie tolerance)
    ("prAuc", "probability", True, 0.01),
    ("rocAuc", "probability", True, 0.01),
    ("recall", "threshold", True, 0.02),
    ("brier", "probability", False, 0.005),
    ("ece", "probability", False, 0.01),
]


def select_model(validation: dict[str, dict[str, Any]], prefer_on_tie: str = "logistic_regression") -> dict[str, Any]:
    """Pick a model from validation metrics only.

    Each candidate is ranked on PR-AUC, ROC-AUC, recall at its validation-tuned threshold
    (ability to find risky borrowers), Brier score and ECE (reliable probabilities). The lowest
    mean rank wins. Gaps smaller than a per-metric tolerance count as ties, and a remaining tie goes to the
    simpler model.
    """
    names = list(validation)
    per_metric: dict[str, dict[str, float]] = {}
    for key, where, higher, tol in SELECTION_CRITERIA:
        values = {n: float(validation[n][where][key]) for n in names}
        per_metric[key] = _ranks(values, higher, tol)
    mean_rank = {n: float(np.mean([per_metric[k][n] for k in per_metric])) for n in names}

    def sort_key(n: str) -> tuple[float, int]:
        return (mean_rank[n], 0 if n == prefer_on_tie else 1)

    winner = sorted(names, key=sort_key)[0]
    others = [n for n in names if n != winner]
    reason = (
        f"{winner} had the lowest mean validation rank ({mean_rank[winner]:.2f}"
        + "".join(f" vs {mean_rank[o]:.2f} for {o}" for o in others)
        + ") across PR-AUC, ROC-AUC, recall at the tuned threshold, Brier score and ECE."
    )
    return {
        "selected": winner,
        "meanRank": mean_rank,
        "ranksByMetric": per_metric,
        "criteria": [{"metric": k, "higherIsBetter": h, "tieTolerance": t} for k, _, h, t in SELECTION_CRITERIA],
        "reason": reason,
    }

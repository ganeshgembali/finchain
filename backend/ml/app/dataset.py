"""Synthetic borrower dataset.

Everything here is invented. No real person, loan or bank record is used.

Generation (all random draws use one seeded numpy Generator, so a seed gives identical data):

1. Raw inputs are drawn from distributions chosen to resemble the ranges the Express API
   accepts (INR amounts, 0-100 scores):
   - monthlyIncome: log-normal around 32,000, clipped to 8,000-300,000.
   - existingMonthlyObligations: income x Beta(1.6, 6), clipped to 90% of income.
   - requestedAmount: 12 x income x log-normal(median 0.35), clipped to 5,000-1,000,000.
   - tenureMonths: one of 3, 6, 12, 18, 24, 36, 48, 60, 84 (weighted toward shorter terms).
   - repaymentHistoryScore: Beta(5, 2.2) x 100.
   - incomeStability: Beta(4, 2.5) x 100 plus a small income effect, clipped to 0-100.
   - cashFlowVariability: roughly 100 - incomeStability plus noise, clipped to 0-100.
2. Derived ratios are computed (see features.py).
3. A latent risk score is built from a hand-written formula (LATENT_FORMULA below) with
   Gaussian noise, so the label is not a deterministic function of the features.
4. The intercept is found by bisection so the overall default rate equals `target_rate`.
5. `defaulted` ~ Bernoulli(sigmoid(latent score)).

The label therefore encodes our own assumptions about what makes a loan risky. A model trained
on it learns those assumptions. It says nothing about real-world default behaviour.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from .features import INPUT_FEATURES, add_derived_features

TARGET = "defaulted"

LATENT_FORMULA = (
    "z = intercept"
    " + 2.6 * min(projectedObligationRatio, 1.5)"
    " + 1.2 * min(loanToAnnualIncomeRatio, 2.0)"
    " - 0.035 * (repaymentHistoryScore - 50)"
    " - 0.020 * (incomeStability - 50)"
    " + 0.025 * (cashFlowVariability - 50)"
    " + 0.9  * [projectedObligationRatio > 0.6]"
    " + 0.8  * [cashFlowVariability > 70 and incomeStability < 40]"
    " + Normal(0, 0.5)"
)

TENURES = np.array([3, 6, 12, 18, 24, 36, 48, 60, 84])
TENURE_WEIGHTS = np.array([0.06, 0.12, 0.22, 0.12, 0.18, 0.14, 0.07, 0.06, 0.03])


@dataclass(frozen=True)
class DatasetSpec:
    n_samples: int = 6000
    seed: int = 42
    target_rate: float = 0.20
    noise_sd: float = 0.5


def _latent(df: pd.DataFrame, noise: np.ndarray) -> np.ndarray:
    return (
        2.6 * np.minimum(df["projectedObligationRatio"], 1.5)
        + 1.2 * np.minimum(df["loanToAnnualIncomeRatio"], 2.0)
        - 0.035 * (df["repaymentHistoryScore"] - 50)
        - 0.020 * (df["incomeStability"] - 50)
        + 0.025 * (df["cashFlowVariability"] - 50)
        + 0.9 * (df["projectedObligationRatio"] > 0.6)
        + 0.8 * ((df["cashFlowVariability"] > 70) & (df["incomeStability"] < 40))
        + noise
    ).to_numpy()


def _solve_intercept(base: np.ndarray, target_rate: float) -> float:
    """Bisection on the intercept so that mean(sigmoid(base + b)) == target_rate."""
    lo, hi = -30.0, 30.0
    for _ in range(100):
        mid = (lo + hi) / 2
        rate = float(np.mean(1.0 / (1.0 + np.exp(-(base + mid)))))
        if rate < target_rate:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def generate_dataset(spec: DatasetSpec = DatasetSpec()) -> pd.DataFrame:
    if spec.n_samples < 200:
        raise ValueError("n_samples must be at least 200")
    if not 0.01 <= spec.target_rate <= 0.5:
        raise ValueError("target_rate must be between 0.01 and 0.5")
    rng = np.random.default_rng(spec.seed)
    n = spec.n_samples

    income = np.clip(rng.lognormal(mean=np.log(32_000), sigma=0.55, size=n), 8_000, 300_000)
    obligations = np.minimum(income * rng.beta(1.6, 6.0, size=n), income * 0.9)
    requested = np.clip(income * 12 * rng.lognormal(np.log(0.35), 0.8, size=n), 5_000, 1_000_000)
    tenure = rng.choice(TENURES, size=n, p=TENURE_WEIGHTS)
    repayment = rng.beta(5.0, 2.2, size=n) * 100
    income_effect = 8.0 * (np.log(income) - np.log(32_000))
    stability = np.clip(rng.beta(4.0, 2.5, size=n) * 100 + income_effect, 0, 100)
    variability = np.clip(100 - stability + rng.normal(0, 18, size=n), 0, 100)

    df = pd.DataFrame(
        {
            "monthlyIncome": np.round(income).astype(int),
            "existingMonthlyObligations": np.round(obligations).astype(int),
            "requestedAmount": np.round(requested).astype(int),
            "tenureMonths": tenure.astype(int),
            "repaymentHistoryScore": np.round(repayment, 1),
            "incomeStability": np.round(stability, 1),
            "cashFlowVariability": np.round(variability, 1),
        }
    )[INPUT_FEATURES]
    full = add_derived_features(df)
    base = _latent(full, rng.normal(0.0, spec.noise_sd, size=n))
    intercept = _solve_intercept(base, spec.target_rate)
    p = 1.0 / (1.0 + np.exp(-(base + intercept)))
    df[TARGET] = (rng.random(n) < p).astype(int)
    return df.reset_index(drop=True)

"""Feature definitions shared by dataset generation, training and serving.

Inputs come from fields that already exist on the Express API's loan application
(a snapshot of the borrower profile plus the requested loan). Fields the backend does not
have (monthly expenses, outstanding debt balance, interest rate) are deliberately not used.
"""
from __future__ import annotations

import pandas as pd

# Raw inputs, named exactly like the Express API fields.
INPUT_FEATURES: list[str] = [
    "monthlyIncome",  # INR / month
    "existingMonthlyObligations",  # INR / month (existing EMIs and similar)
    "requestedAmount",  # INR
    "tenureMonths",
    "repaymentHistoryScore",  # 0-100, higher is better
    "incomeStability",  # 0-100, higher is better
    "cashFlowVariability",  # 0-100, higher means more volatile
]

DERIVED_FEATURES: list[str] = [
    "debtToIncomeRatio",
    "loanToAnnualIncomeRatio",
    "installmentToIncomeRatio",
    "projectedObligationRatio",
]

MODEL_FEATURES: list[str] = INPUT_FEATURES + DERIVED_FEATURES

FEATURE_LABELS: dict[str, str] = {
    "monthlyIncome": "Monthly income",
    "existingMonthlyObligations": "Existing monthly obligations",
    "requestedAmount": "Requested loan amount",
    "tenureMonths": "Loan tenure (months)",
    "repaymentHistoryScore": "Repayment history score",
    "incomeStability": "Income stability score",
    "cashFlowVariability": "Cash-flow variability",
    "debtToIncomeRatio": "Debt-to-income ratio",
    "loanToAnnualIncomeRatio": "Loan-to-annual-income ratio",
    "installmentToIncomeRatio": "Estimated installment-to-income ratio",
    "projectedObligationRatio": "Projected obligation ratio (existing + new installment, vs income)",
}

# How each feature is formatted in plain-English text.
FEATURE_KIND: dict[str, str] = {
    "monthlyIncome": "money",
    "existingMonthlyObligations": "money",
    "requestedAmount": "money",
    "tenureMonths": "int",
    "repaymentHistoryScore": "score",
    "incomeStability": "score",
    "cashFlowVariability": "score",
    "debtToIncomeRatio": "ratio",
    "loanToAnnualIncomeRatio": "ratio",
    "installmentToIncomeRatio": "ratio",
    "projectedObligationRatio": "ratio",
}


def add_derived_features(df: pd.DataFrame) -> pd.DataFrame:
    """Return a copy of `df` with the derived ratio features added.

    The monthly installment is principal / tenure. Interest is ignored because the loan
    record carries no rate; this is a simplification of a synthetic demo model.
    """
    out = df.copy()
    income = out["monthlyIncome"].astype(float)
    installment = out["requestedAmount"].astype(float) / out["tenureMonths"].astype(float)
    out["debtToIncomeRatio"] = out["existingMonthlyObligations"] / income
    out["loanToAnnualIncomeRatio"] = out["requestedAmount"] / (income * 12.0)
    out["installmentToIncomeRatio"] = installment / income
    out["projectedObligationRatio"] = (out["existingMonthlyObligations"] + installment) / income
    return out


def feature_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Raw inputs -> model input frame with columns in MODEL_FEATURES order."""
    missing = [c for c in INPUT_FEATURES if c not in df.columns]
    if missing:
        raise ValueError(f"missing input features: {missing}")
    return add_derived_features(df[INPUT_FEATURES].astype(float))[MODEL_FEATURES]

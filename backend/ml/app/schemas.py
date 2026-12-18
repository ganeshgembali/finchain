"""Pydantic request/response models. Field names match the Express API (camelCase)."""
from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

# strict=True: JSON numbers only (no "5000" strings, no booleans). inf/NaN are rejected.
Money = Annotated[float, Field(strict=True, allow_inf_nan=False)]
Score = Annotated[float, Field(strict=True, allow_inf_nan=False, ge=0, le=100)]

# Realistic bounds for INR amounts. Values outside these are rejected, not extrapolated.
INCOME_RANGE = (1_000, 1_000_000)
OBLIGATIONS_MAX = 1_000_000
AMOUNT_RANGE = (1_000, 10_000_000)
TENURE_RANGE = (1, 120)
MAX_OBLIGATION_TO_INCOME = 3.0


class PredictRequest(BaseModel):
    """Borrower and loan inputs. Unknown fields are rejected (no arbitrary feature names)."""

    model_config = ConfigDict(extra="forbid")

    monthlyIncome: Annotated[float, Field(strict=True, allow_inf_nan=False, ge=INCOME_RANGE[0], le=INCOME_RANGE[1])]
    existingMonthlyObligations: Annotated[float, Field(strict=True, allow_inf_nan=False, ge=0, le=OBLIGATIONS_MAX)]
    requestedAmount: Annotated[float, Field(strict=True, allow_inf_nan=False, ge=AMOUNT_RANGE[0], le=AMOUNT_RANGE[1])]
    tenureMonths: Annotated[int, Field(strict=True, ge=TENURE_RANGE[0], le=TENURE_RANGE[1])]
    repaymentHistoryScore: Score
    incomeStability: Score
    cashFlowVariability: Score

    @model_validator(mode="after")
    def _obligations_plausible(self) -> "PredictRequest":
        if self.existingMonthlyObligations > MAX_OBLIGATION_TO_INCOME * self.monthlyIncome:
            raise ValueError(
                f"existingMonthlyObligations cannot exceed {MAX_OBLIGATION_TO_INCOME:g} times monthlyIncome"
            )
        return self


RiskCategory = Literal["LOW", "MEDIUM", "HIGH"]


class Factor(BaseModel):
    feature: str
    label: str
    value: float
    contribution: float = Field(description="SHAP value in the unit given by explanation.contributionUnit")
    direction: Literal["INCREASES_RISK", "DECREASES_RISK"]


class Explanation(BaseModel):
    method: str
    contributionUnit: Literal["log-odds", "probability"]
    baseValue: float
    topFactors: list[Factor]
    summary: str


class Assessment(BaseModel):
    defaultProbability: float = Field(ge=0, le=1)
    riskCategory: RiskCategory
    thresholds: dict[str, float]
    modelVersion: str
    modelType: str
    predictedAt: str


class PredictResponse(BaseModel):
    assessment: Assessment
    inputFeatures: dict[str, float]
    derivedFeatures: dict[str, float]
    explanation: Explanation
    inputWarnings: list[str]
    disclaimer: str

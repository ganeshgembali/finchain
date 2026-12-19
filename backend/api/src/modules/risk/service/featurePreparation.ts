import type { MlFeatures } from '../../../integrations/ml/ml.types.js';
import type { LoanApplication } from '../../loans/types/loan.types.js';

/** Where each ML input came from. Stored with the assessment. */
export type FeatureSource = Record<keyof MlFeatures, string>;

export type FeaturePreparation =
  | { ok: true; features: MlFeatures; sources: FeatureSource; warnings: string[] }
  | { ok: false; code: string; message: string };

/** Accepted ranges of the ML service (backend/ml/app/schemas.py). */
export const ML_LIMITS = {
  monthlyIncomeMin: 1_000,
  monthlyIncomeMax: 1_000_000,
  obligationsMax: 1_000_000,
  maxObligationToIncome: 3,
  requestedAmountMin: 1_000,
  requestedAmountMax: 10_000_000,
} as const;

const NOT_AVAILABLE =
  'NOT_AVAILABLE: no backend observations exist; sent as null and imputed by the ML pipeline';

/**
 * Builds the ML request from the persisted loan (its profile snapshot), never from client input.
 * Returns `ok: false` when the model cannot score the application safely; the caller then
 * routes it to manual review instead of inventing values.
 */
export function prepareFeatures(loan: Pick<
  LoanApplication,
  'financialSnapshot' | 'requestedAmount' | 'tenureMonths' | 'repaymentHistoryScore' | 'incomeStability' | 'cashFlowVariability'
>): FeaturePreparation {
  const snap = loan.financialSnapshot;
  if (!snap) {
    return {
      ok: false,
      code: 'MISSING_FINANCIAL_SNAPSHOT',
      message: 'The application has no financial snapshot (monthlyRevenue, monthlyBusinessExpenses, existingMonthlyEmi).',
    };
  }
  const income = snap.estimatedMonthlyCashFlow;
  if (income < ML_LIMITS.monthlyIncomeMin || income > ML_LIMITS.monthlyIncomeMax) {
    return {
      ok: false,
      code: 'CASH_FLOW_OUT_OF_MODEL_RANGE',
      message: `Estimated monthly cash flow (revenue minus expenses) is ₹${income}; the model accepts ₹${ML_LIMITS.monthlyIncomeMin}-₹${ML_LIMITS.monthlyIncomeMax}.`,
    };
  }
  if (snap.existingMonthlyEmi > ML_LIMITS.obligationsMax || snap.existingMonthlyEmi > ML_LIMITS.maxObligationToIncome * income) {
    return {
      ok: false,
      code: 'OBLIGATIONS_OUT_OF_MODEL_RANGE',
      message: `Existing monthly EMI (₹${snap.existingMonthlyEmi}) is outside the model's range relative to estimated cash flow.`,
    };
  }
  if (loan.requestedAmount < ML_LIMITS.requestedAmountMin || loan.requestedAmount > ML_LIMITS.requestedAmountMax) {
    return {
      ok: false,
      code: 'AMOUNT_OUT_OF_MODEL_RANGE',
      message: `Requested amount is outside the model's range (₹${ML_LIMITS.requestedAmountMin}-₹${ML_LIMITS.requestedAmountMax}).`,
    };
  }

  const features: MlFeatures = {
    monthlyIncome: income,
    existingMonthlyObligations: snap.existingMonthlyEmi,
    requestedAmount: loan.requestedAmount,
    tenureMonths: loan.tenureMonths,
    repaymentHistoryScore: loan.repaymentHistoryScore,
    incomeStability: loan.incomeStability,
    cashFlowVariability: loan.cashFlowVariability,
  };
  const sources: FeatureSource = {
    monthlyIncome:
      'ESTIMATED: monthlyRevenue - monthlyBusinessExpenses from the profile snapshot (business cash-flow proxy, not verified personal income)',
    existingMonthlyObligations: 'PROFILE_SNAPSHOT: existingMonthlyEmi (INR per month)',
    requestedAmount: 'LOAN_APPLICATION',
    tenureMonths: 'LOAN_APPLICATION',
    repaymentHistoryScore: loan.repaymentHistoryScore === null ? NOT_AVAILABLE : 'BACKEND_REPAYMENT_RECORDS',
    incomeStability: loan.incomeStability === null ? NOT_AVAILABLE : 'BACKEND_RECORDS',
    cashFlowVariability: loan.cashFlowVariability === null ? NOT_AVAILABLE : 'BACKEND_RECORDS',
  };
  const warnings = ['monthlyIncome is an estimate (revenue minus expenses), not verified income.'];
  if (loan.repaymentHistoryScore === null) {
    warnings.push('No backend repayment records exist for this borrower, so repayment history was imputed.');
  }
  if (loan.incomeStability === null || loan.cashFlowVariability === null) {
    warnings.push('No financial time series exists, so income stability and cash-flow variability were imputed.');
  }
  return { ok: true, features, sources, warnings };
}

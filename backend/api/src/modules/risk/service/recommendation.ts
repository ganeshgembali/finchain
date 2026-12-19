import type { Config } from '../../../config/env.js';
import type { RiskCategory } from '../types/risk.types.js';

export const RECOMMENDATION_POLICY = 'HACKATHON_DEMO_POLICY';
export const RECOMMENDATION_POLICY_VERSION = '1';

export interface Recommendation {
  amount: number | null;
  manualReviewRequired: boolean;
  policy: string;
  policyVersion: string;
  reason: string;
}

export type RecommendationConfig = Pick<
  Config,
  'RECOMMENDATION_MAX_INSTALLMENT_RATIO' | 'RECOMMENDATION_MEDIUM_RISK_FACTOR'
>;

/**
 * Demo affordability rule, configurable through env. Not an official banking or regulatory rule,
 * and never an automatic approval: the lender decides.
 *
 *   capacity = (maxRatio x estimated cash flow - existing EMI) x tenure   (interest ignored)
 *   LOW    -> min(requested, capacity)
 *   MEDIUM -> min(requested, capacity x mediumFactor)
 *   HIGH or no model result -> no amount, manual review
 * Rounded down to the nearest ₹1,000 and never above the requested amount.
 */
export function recommendAmount(
  input: {
    requestedAmount: number;
    tenureMonths: number;
    estimatedMonthlyCashFlow: number;
    existingMonthlyEmi: number;
    riskCategory: RiskCategory | null;
  },
  cfg: RecommendationConfig,
): Recommendation {
  const base = { policy: RECOMMENDATION_POLICY, policyVersion: RECOMMENDATION_POLICY_VERSION };
  const manual = (reason: string): Recommendation => ({ ...base, amount: null, manualReviewRequired: true, reason });

  if (!input.riskCategory) return manual('No model result is available; manual review required.');
  if (input.riskCategory === 'HIGH') return manual('High model risk; manual review required.');

  const ratio = cfg.RECOMMENDATION_MAX_INSTALLMENT_RATIO;
  const monthlyCapacity = ratio * input.estimatedMonthlyCashFlow - input.existingMonthlyEmi;
  if (monthlyCapacity <= 0) {
    return manual(`Existing EMI uses the whole ${Math.round(ratio * 100)}% cash-flow allowance; manual review required.`);
  }
  const factor = input.riskCategory === 'MEDIUM' ? cfg.RECOMMENDATION_MEDIUM_RISK_FACTOR : 1;
  const capacity = monthlyCapacity * input.tenureMonths * factor;
  const amount = Math.floor(Math.min(input.requestedAmount, capacity) / 1000) * 1000;
  if (amount < 1000) return manual('Estimated repayment capacity is below ₹1,000; manual review required.');

  const capped = amount < input.requestedAmount;
  return {
    ...base,
    amount,
    manualReviewRequired: false,
    reason:
      `${input.riskCategory} model risk. Installment allowance ${Math.round(ratio * 100)}% of estimated cash flow minus existing EMI` +
      (factor < 1 ? `, x${factor} for MEDIUM risk` : '') +
      (capped ? `; capacity is below the requested amount.` : `; covers the requested amount.`),
  };
}

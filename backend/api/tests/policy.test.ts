import { describe, expect, it } from 'vitest';
import { ML_FEATURE_ORDER } from '../src/integrations/ml/ml.types.js';
import { prepareFeatures } from '../src/modules/risk/service/featurePreparation.js';
import { recommendAmount } from '../src/modules/risk/service/recommendation.js';

const loan = (over: Record<string, unknown> = {}) => ({
  financialSnapshot: { monthlyRevenue: 150000, monthlyBusinessExpenses: 105000, existingMonthlyEmi: 5000, estimatedMonthlyCashFlow: 45000 },
  requestedAmount: 100000,
  tenureMonths: 12,
  repaymentHistoryScore: null,
  incomeStability: null,
  cashFlowVariability: null,
  ...over,
});
const cfg = { RECOMMENDATION_MAX_INSTALLMENT_RATIO: 0.5, RECOMMENDATION_MEDIUM_RISK_FACTOR: 0.75 };

describe('feature preparation', () => {
  it('produces exactly the model features in the model order, from the snapshot', () => {
    const p = prepareFeatures(loan() as never);
    if (!p.ok) throw new Error('expected ok');
    expect(Object.keys(p.features)).toEqual([...ML_FEATURE_ORDER]);
    expect(p.features).toEqual({
      monthlyIncome: 45000, existingMonthlyObligations: 5000, requestedAmount: 100000, tenureMonths: 12,
      repaymentHistoryScore: null, incomeStability: null, cashFlowVariability: null,
    });
    expect(p.sources.monthlyIncome).toMatch(/not verified personal income/);
  });

  it('matches the ML service feature list', async () => {
    const { readFileSync } = await import('node:fs');
    const py = readFileSync(new URL('../../ml/app/features.py', import.meta.url), 'utf8');
    const start = py.indexOf('= [', py.indexOf('INPUT_FEATURES'));
    const block = py.slice(start, py.indexOf(']', start));
    expect([...block.matchAll(/"(\w+)"/g)].map((m) => m[1])).toEqual([...ML_FEATURE_ORDER]);
  });

  it.each([
    ['no snapshot', { financialSnapshot: null }, 'MISSING_FINANCIAL_SNAPSHOT'],
    ['cash flow below model minimum', { financialSnapshot: { monthlyRevenue: 1500, monthlyBusinessExpenses: 1000, existingMonthlyEmi: 0, estimatedMonthlyCashFlow: 500 } }, 'CASH_FLOW_OUT_OF_MODEL_RANGE'],
    ['negative cash flow', { financialSnapshot: { monthlyRevenue: 1000, monthlyBusinessExpenses: 2000, existingMonthlyEmi: 0, estimatedMonthlyCashFlow: -1000 } }, 'CASH_FLOW_OUT_OF_MODEL_RANGE'],
    ['EMI above 3x cash flow', { financialSnapshot: { monthlyRevenue: 20000, monthlyBusinessExpenses: 10000, existingMonthlyEmi: 30001, estimatedMonthlyCashFlow: 10000 } }, 'OBLIGATIONS_OUT_OF_MODEL_RANGE'],
    ['amount above model max', { requestedAmount: 20_000_000 }, 'AMOUNT_OUT_OF_MODEL_RANGE'],
  ])('routes to review: %s', (_n, over, code) => {
    const p = prepareFeatures(loan(over) as never);
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.code).toBe(code);
  });
});

describe('HACKATHON_DEMO_POLICY recommendation', () => {
  const base = { requestedAmount: 100000, tenureMonths: 12, estimatedMonthlyCashFlow: 45000, existingMonthlyEmi: 5000 };

  it('LOW: capped at the requested amount when capacity is higher', () => {
    // (0.5*45000 - 5000) * 12 = 210000 -> min(100000, 210000)
    expect(recommendAmount({ ...base, riskCategory: 'LOW' }, cfg)).toMatchObject({ amount: 100000, manualReviewRequired: false });
  });
  it('MEDIUM: capacity x factor, rounded down to ₹1,000', () => {
    // 17500 * 6 * 0.75 = 78750 -> 78000
    expect(recommendAmount({ ...base, tenureMonths: 6, riskCategory: 'MEDIUM' }, cfg).amount).toBe(78000);
  });
  it('HIGH or no result: manual review, no number', () => {
    expect(recommendAmount({ ...base, riskCategory: 'HIGH' }, cfg)).toMatchObject({ amount: null, manualReviewRequired: true });
    expect(recommendAmount({ ...base, riskCategory: null }, cfg)).toMatchObject({ amount: null, manualReviewRequired: true });
  });
  it('no repayment capacity: manual review', () => {
    expect(recommendAmount({ ...base, existingMonthlyEmi: 30000, riskCategory: 'LOW' }, cfg).amount).toBeNull();
  });
  it('is configurable and records policy name/version', () => {
    const r = recommendAmount({ ...base, riskCategory: 'LOW' }, { ...cfg, RECOMMENDATION_MAX_INSTALLMENT_RATIO: 0.2 });
    expect(r).toMatchObject({ amount: 48000, policy: 'HACKATHON_DEMO_POLICY', policyVersion: '1' }); // (9000-5000)*12
    expect(r.reason).toMatch(/20%/);
  });
  it('never exceeds the requested amount', () => {
    for (const requestedAmount of [1000, 5000, 99999]) {
      expect(recommendAmount({ ...base, requestedAmount, riskCategory: 'LOW' }, cfg).amount!).toBeLessThanOrEqual(requestedAmount);
    }
  });
});

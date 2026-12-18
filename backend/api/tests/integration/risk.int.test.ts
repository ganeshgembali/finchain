import { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoRiskAssessmentRepository } from '../../src/modules/risk/repository/riskAssessment.mongo.repository.js';
import { mlPrediction } from '../fakeMl.js';
import { buildAllIndexes, connectTestDatabase, disconnectTestDatabase, hasTestDatabase } from './mongo.js';

// Real MongoDB. Skipped when MONGODB_TEST_URI is not configured.
describe.skipIf(!hasTestDatabase)('risk assessment repository (real MongoDB)', () => {
  const repo = new MongoRiskAssessmentRepository();
  beforeAll(async () => {
    await connectTestDatabase();
    await buildAllIndexes();
  });
  afterAll(disconnectTestDatabase);

  const features = {
    monthlyIncome: 45000, existingMonthlyObligations: 5000, requestedAmount: 100000, tenureMonths: 12,
    repaymentHistoryScore: null, incomeStability: null, cashFlowVariability: null,
  };
  const record = (loanId: string, at: Date) => {
    const p = mlPrediction(features);
    return {
      loanId, assessedBy: new Types.ObjectId().toHexString(),
      defaultProbability: p.assessment.defaultProbability, riskCategory: p.assessment.riskCategory,
      thresholds: p.assessment.thresholds, modelVersion: p.assessment.modelVersion, modelType: p.assessment.modelType,
      inputFeatures: p.inputFeatures, derivedFeatures: p.derivedFeatures, explanation: p.explanation,
      inputWarnings: [], disclaimer: p.disclaimer, assessedAt: at,
      trigger: 'AUTOMATIC' as const, featureSources: { monthlyIncome: 'ESTIMATED' }, imputedFeatures: p.imputedFeatures,
      dataQualityWarnings: ['test warning'], cibil: { score: 735, source: 'BORROWER_PROVIDED' as const, verificationStatus: 'UNVERIFIED' as const },
      recommendation: { amount: 75000, manualReviewRequired: false, policy: 'HACKATHON_DEMO_POLICY', policyVersion: '1', reason: 'test' },
    };
  };

  it('round-trips an assessment including the SHAP explanation', async () => {
    const loanId = new Types.ObjectId().toHexString();
    const created = await repo.create(record(loanId, new Date()));
    const found = await repo.findLatestByLoanId(loanId);
    expect(found).toEqual(created);
    expect(found?.explanation.topFactors[0]).toMatchObject({ direction: 'INCREASES_RISK' });
    expect(found?.inputFeatures.monthlyIncome).toBe(45000);
  });

  it('returns the latest assessment and supports deletion', async () => {
    const loanId = new Types.ObjectId().toHexString();
    await repo.create(record(loanId, new Date('2025-01-01T00:00:00Z')));
    const newer = await repo.create(record(loanId, new Date('2025-02-01T00:00:00Z')));
    expect((await repo.findLatestByLoanId(loanId))?.id).toBe(newer.id);
    expect((await repo.findLatestByLoanIds([loanId, new Types.ObjectId().toHexString()])).get(loanId)?.id).toBe(newer.id);
    await repo.deleteById(newer.id);
    expect((await repo.findLatestByLoanId(loanId))?.id).not.toBe(newer.id);
    expect(await repo.findLatestByLoanId('not-an-id')).toBeNull();
  });
});

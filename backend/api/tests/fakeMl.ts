import type { MlClient, MlFeatures, MlPrediction } from '../src/integrations/ml/ml.types.js';

/** Builds a response shaped like the real ML service's `data` payload. */
export function mlPrediction(features: MlFeatures, over: Partial<MlPrediction['assessment']> = {}): MlPrediction {
  const installment = features.requestedAmount / features.tenureMonths;
  const projected = (features.existingMonthlyObligations + installment) / features.monthlyIncome;
  const p = Math.min(0.95, Math.max(0.01, projected * 0.8));
  const riskCategory = p >= 0.4 ? 'HIGH' : p >= 0.15 ? 'MEDIUM' : 'LOW';
  return {
    assessment: {
      defaultProbability: p,
      riskCategory,
      thresholds: { medium: 0.15, high: 0.4 },
      modelVersion: 'test-model-1',
      modelType: 'logistic_regression',
      predictedAt: '2025-01-01T00:00:00+00:00',
      ...over,
    },
    inputFeatures: { ...features },
    derivedFeatures: { projectedObligationRatio: projected },
    explanation: {
      method: 'SHAP LinearExplainer',
      contributionUnit: 'log-odds',
      baseValue: -2,
      topFactors: [
        { feature: 'projectedObligationRatio', label: 'Projected obligation ratio', value: projected, contribution: 0.5, direction: 'INCREASES_RISK' },
        { feature: 'repaymentHistoryScore', label: 'Repayment history score', value: features.repaymentHistoryScore, contribution: -0.3, direction: 'DECREASES_RISK' },
      ],
      summary: 'Test summary.',
    },
    inputWarnings: [],
    disclaimer: 'Statistical estimate; a lender decides.',
  };
}

export interface FakeMl extends MlClient {
  calls: { features: MlFeatures; requestId?: string | undefined }[];
}

export function fakeMlClient(behaviour?: (f: MlFeatures) => Promise<MlPrediction> | MlPrediction): FakeMl {
  const calls: FakeMl['calls'] = [];
  return {
    calls,
    async predict(features, opts) {
      calls.push({ features, requestId: opts?.requestId });
      return behaviour ? behaviour(features) : mlPrediction(features);
    },
  };
}

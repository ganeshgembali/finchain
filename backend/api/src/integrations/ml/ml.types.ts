import { z } from 'zod';

/**
 * The ML service's seven input features, in the model's feature order
 * (backend/ml/app/features.py INPUT_FEATURES). The last three may be null: the ML pipeline
 * then fills them with its training-split medians and reports them in `imputedFeatures`.
 */
export const ML_FEATURE_ORDER = [
  'monthlyIncome',
  'existingMonthlyObligations',
  'requestedAmount',
  'tenureMonths',
  'repaymentHistoryScore',
  'incomeStability',
  'cashFlowVariability',
] as const;

export interface MlFeatures {
  monthlyIncome: number;
  existingMonthlyObligations: number;
  requestedAmount: number;
  tenureMonths: number;
  repaymentHistoryScore: number | null;
  incomeStability: number | null;
  cashFlowVariability: number | null;
}

const factorSchema = z.object({
  feature: z.string(),
  label: z.string(),
  value: z.number(),
  contribution: z.number(),
  direction: z.enum(['INCREASES_RISK', 'DECREASES_RISK']),
  imputed: z.boolean().default(false),
});

const imputedFeatureSchema = z.object({
  feature: z.string(),
  label: z.string(),
  imputedValue: z.number(),
  source: z.string(),
});

/** Validates the `data` payload of POST /predict. The Express API never trusts it blindly. */
export const mlPredictionSchema = z.object({
  assessment: z.object({
    defaultProbability: z.number().min(0).max(1),
    riskCategory: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    thresholds: z.object({ medium: z.number(), high: z.number() }),
    modelVersion: z.string().min(1),
    modelType: z.string().min(1),
    predictedAt: z.string(),
  }),
  inputFeatures: z.record(z.string(), z.number().nullable()),
  derivedFeatures: z.record(z.string(), z.number()),
  imputedFeatures: z.array(imputedFeatureSchema).max(20).default([]),
  explanation: z.object({
    method: z.string(),
    contributionUnit: z.enum(['log-odds', 'probability']),
    baseValue: z.number(),
    topFactors: z.array(factorSchema).max(20),
    summary: z.string(),
  }),
  inputWarnings: z.array(z.string()),
  disclaimer: z.string(),
});

export type MlPrediction = z.infer<typeof mlPredictionSchema>;

export interface MlClient {
  predict(features: MlFeatures, opts?: { requestId?: string }): Promise<MlPrediction>;
}

import { z } from 'zod';

/** Inputs the ML service expects. Names match the loan application fields. */
export interface MlFeatures {
  monthlyIncome: number;
  existingMonthlyObligations: number;
  requestedAmount: number;
  tenureMonths: number;
  repaymentHistoryScore: number;
  incomeStability: number;
  cashFlowVariability: number;
}

const factorSchema = z.object({
  feature: z.string(),
  label: z.string(),
  value: z.number(),
  contribution: z.number(),
  direction: z.enum(['INCREASES_RISK', 'DECREASES_RISK']),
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
  inputFeatures: z.record(z.string(), z.number()),
  derivedFeatures: z.record(z.string(), z.number()),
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

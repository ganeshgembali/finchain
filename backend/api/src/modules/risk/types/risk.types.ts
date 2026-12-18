import type { MlPrediction } from '../../../integrations/ml/ml.types.js';

export const RISK_CATEGORIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type RiskCategory = (typeof RISK_CATEGORIES)[number];

export interface RiskAssessment {
  id: string;
  loanId: string;
  assessedBy: string;
  defaultProbability: number;
  riskCategory: RiskCategory;
  thresholds: { medium: number; high: number };
  modelVersion: string;
  modelType: string;
  inputFeatures: Record<string, number>;
  derivedFeatures: Record<string, number>;
  explanation: MlPrediction['explanation'];
  inputWarnings: string[];
  disclaimer: string;
  assessedAt: Date;
}

export type NewRiskAssessment = Omit<RiskAssessment, 'id'>;

export interface RiskAssessmentRepository {
  create(data: NewRiskAssessment): Promise<RiskAssessment>;
  findLatestByLoanId(loanId: string): Promise<RiskAssessment | null>;
  /** Used only to undo an assessment that lost a concurrent status change. */
  deleteById(id: string): Promise<void>;
}

export interface RiskAssessmentDto extends Omit<RiskAssessment, 'assessedAt'> {
  assessedAt: string;
}

export const toRiskDto = (r: RiskAssessment): RiskAssessmentDto => ({ ...r, assessedAt: r.assessedAt.toISOString() });

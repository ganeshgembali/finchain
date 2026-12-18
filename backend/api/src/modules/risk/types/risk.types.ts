import type { MlPrediction } from '../../../integrations/ml/ml.types.js';
import type { CibilSnapshot } from '../../loans/types/loan.types.js';
import type { Recommendation } from '../service/recommendation.js';

export const RISK_CATEGORIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type RiskCategory = (typeof RISK_CATEGORIES)[number];

export type AssessmentTrigger = 'AUTOMATIC' | 'MANUAL';

export interface ImputedFeature {
  feature: string;
  label: string;
  imputedValue: number;
  source: string;
}

export interface RiskAssessment {
  id: string;
  loanId: string;
  /** User whose request triggered the assessment (the borrower for automatic ones). */
  assessedBy: string;
  trigger: AssessmentTrigger;
  defaultProbability: number;
  riskCategory: RiskCategory;
  thresholds: { medium: number; high: number };
  modelVersion: string;
  modelType: string;
  inputFeatures: Record<string, number | null>;
  derivedFeatures: Record<string, number>;
  /** Where each model input came from (profile snapshot, loan, estimate, not available). */
  featureSources: Record<string, string>;
  imputedFeatures: ImputedFeature[];
  explanation: MlPrediction['explanation'];
  /** ML range warnings returned by the model service. */
  inputWarnings: string[];
  /** Backend data-quality notes (estimates, missing history, imputation). */
  dataQualityWarnings: string[];
  /** Shown to the lender alongside the result. CIBIL is NOT a model feature. */
  cibil: CibilSnapshot;
  recommendation: Recommendation;
  disclaimer: string;
  assessedAt: Date;
}

export type NewRiskAssessment = Omit<RiskAssessment, 'id'>;

export interface RiskAssessmentRepository {
  create(data: NewRiskAssessment): Promise<RiskAssessment>;
  findLatestByLoanId(loanId: string): Promise<RiskAssessment | null>;
  /** Latest assessment per loan id. Loans without one are absent from the map. */
  findLatestByLoanIds(loanIds: string[]): Promise<Map<string, RiskAssessment>>;
  /** Used only to undo an assessment that lost a concurrent status change. */
  deleteById(id: string): Promise<void>;
}

export interface RiskAssessmentDto extends Omit<RiskAssessment, 'assessedAt'> {
  assessedAt: string;
}

export const toRiskDto = (r: RiskAssessment): RiskAssessmentDto => ({ ...r, assessedAt: r.assessedAt.toISOString() });

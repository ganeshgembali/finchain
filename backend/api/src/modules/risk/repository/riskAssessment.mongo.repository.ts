import { Types } from 'mongoose';
import { RiskAssessmentModel } from '../model/riskAssessment.model.js';
import type { NewRiskAssessment, RiskAssessment, RiskAssessmentRepository } from '../types/risk.types.js';

interface Row
  extends Omit<
    RiskAssessment,
    'id' | 'loanId' | 'assessedBy' | 'trigger' | 'featureSources' | 'imputedFeatures' | 'dataQualityWarnings' | 'cibil' | 'recommendation' | 'explanation'
  > {
  _id: Types.ObjectId;
  loanId: Types.ObjectId;
  assessedBy: Types.ObjectId;
  trigger?: RiskAssessment['trigger'];
  featureSources?: Record<string, string>;
  imputedFeatures?: RiskAssessment['imputedFeatures'];
  dataQualityWarnings?: string[];
  cibil?: RiskAssessment['cibil'] | null;
  recommendation?: Partial<RiskAssessment['recommendation']> & { policy?: string | null; reason?: string };
  explanation: Omit<RiskAssessment['explanation'], 'topFactors'> & {
    topFactors: (Omit<RiskAssessment['explanation']['topFactors'][number], 'imputed'> & { imputed?: boolean })[];
  };
}

const toAssessment = (r: Row): RiskAssessment => ({
  id: r._id.toString(),
  loanId: r.loanId.toString(),
  assessedBy: r.assessedBy.toString(),
  trigger: r.trigger ?? 'MANUAL',
  defaultProbability: r.defaultProbability,
  riskCategory: r.riskCategory,
  thresholds: { medium: r.thresholds.medium, high: r.thresholds.high },
  modelVersion: r.modelVersion,
  modelType: r.modelType,
  inputFeatures: r.inputFeatures,
  derivedFeatures: r.derivedFeatures,
  featureSources: r.featureSources ?? {},
  imputedFeatures: (r.imputedFeatures ?? []).map((f) => ({
    feature: f.feature,
    label: f.label,
    imputedValue: f.imputedValue,
    source: f.source,
  })),
  explanation: {
    method: r.explanation.method,
    contributionUnit: r.explanation.contributionUnit,
    baseValue: r.explanation.baseValue,
    topFactors: r.explanation.topFactors.map((f) => ({
      feature: f.feature,
      label: f.label,
      value: f.value,
      contribution: f.contribution,
      direction: f.direction,
      imputed: f.imputed ?? false,
    })),
    summary: r.explanation.summary,
  },
  inputWarnings: r.inputWarnings ?? [],
  dataQualityWarnings: r.dataQualityWarnings ?? [],
  cibil: r.cibil
    ? { score: r.cibil.score ?? null, source: r.cibil.source, verificationStatus: r.cibil.verificationStatus }
    : { score: null, source: 'NOT_PROVIDED', verificationStatus: 'NOT_PROVIDED' },
  recommendation: r.recommendation?.policy
    ? {
        amount: r.recommendation.amount ?? null,
        manualReviewRequired: r.recommendation.manualReviewRequired ?? true,
        policy: r.recommendation.policy,
        policyVersion: r.recommendation.policyVersion ?? '0',
        reason: r.recommendation.reason ?? '',
      }
    : { amount: null, manualReviewRequired: true, policy: 'NONE', policyVersion: '0', reason: 'No recommendation stored.' },
  disclaimer: r.disclaimer,
  assessedAt: r.assessedAt,
});

export class MongoRiskAssessmentRepository implements RiskAssessmentRepository {
  async create(data: NewRiskAssessment): Promise<RiskAssessment> {
    const doc = await RiskAssessmentModel.create(data);
    return toAssessment(doc.toObject() as unknown as Row);
  }

  async findLatestByLoanId(loanId: string): Promise<RiskAssessment | null> {
    if (!Types.ObjectId.isValid(loanId)) return null;
    const r = await RiskAssessmentModel.findOne({ loanId }).sort({ assessedAt: -1, _id: -1 }).lean<Row>();
    return r ? toAssessment(r) : null;
  }

  async findLatestByLoanIds(loanIds: string[]): Promise<Map<string, RiskAssessment>> {
    const ids = loanIds.filter((id) => Types.ObjectId.isValid(id));
    const out = new Map<string, RiskAssessment>();
    if (!ids.length) return out;
    const rows = await RiskAssessmentModel.find({ loanId: { $in: ids } })
      .sort({ assessedAt: -1, _id: -1 })
      .lean<Row[]>();
    for (const r of rows) {
      const key = r.loanId.toString();
      if (!out.has(key)) out.set(key, toAssessment(r));
    }
    return out;
  }

  async deleteById(id: string): Promise<void> {
    if (Types.ObjectId.isValid(id)) await RiskAssessmentModel.deleteOne({ _id: id });
  }
}

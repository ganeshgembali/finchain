import { Types } from 'mongoose';
import { RiskAssessmentModel } from '../model/riskAssessment.model.js';
import type { NewRiskAssessment, RiskAssessment, RiskAssessmentRepository } from '../types/risk.types.js';

interface Row extends Omit<RiskAssessment, 'id' | 'loanId' | 'assessedBy'> {
  _id: Types.ObjectId;
  loanId: Types.ObjectId;
  assessedBy: Types.ObjectId;
}

const toAssessment = (r: Row): RiskAssessment => ({
  id: r._id.toString(),
  loanId: r.loanId.toString(),
  assessedBy: r.assessedBy.toString(),
  defaultProbability: r.defaultProbability,
  riskCategory: r.riskCategory,
  thresholds: { medium: r.thresholds.medium, high: r.thresholds.high },
  modelVersion: r.modelVersion,
  modelType: r.modelType,
  inputFeatures: r.inputFeatures,
  derivedFeatures: r.derivedFeatures,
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
    })),
    summary: r.explanation.summary,
  },
  inputWarnings: r.inputWarnings ?? [],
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

  async deleteById(id: string): Promise<void> {
    if (Types.ObjectId.isValid(id)) await RiskAssessmentModel.deleteOne({ _id: id });
  }
}

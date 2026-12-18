import { Types } from 'mongoose';
import { DuplicateKeyError, isMongoDuplicateKey } from '../../../shared/errors.js';
import { LoanDecisionModel } from '../model/loanDecision.model.js';
import type { LoanDecision, LoanDecisionRepository, NewLoanDecision } from '../types/decision.types.js';

interface Row extends Omit<LoanDecision, 'id' | 'loanId' | 'lenderId' | 'riskAssessmentId'> {
  _id: Types.ObjectId;
  loanId: Types.ObjectId;
  lenderId: Types.ObjectId;
  riskAssessmentId?: Types.ObjectId | null;
}

const toDecision = (r: Row): LoanDecision => ({
  id: r._id.toString(),
  loanId: r.loanId.toString(),
  lenderId: r.lenderId.toString(),
  decision: r.decision,
  approvedAmount: r.approvedAmount ?? null,
  decisionNotes: r.decisionNotes,
  riskAssessmentId: r.riskAssessmentId ? r.riskAssessmentId.toString() : null,
  decidedAt: r.decidedAt,
});

export class MongoLoanDecisionRepository implements LoanDecisionRepository {
  async create(data: NewLoanDecision): Promise<LoanDecision> {
    try {
      const doc = await LoanDecisionModel.create(data);
      return toDecision(doc.toObject() as unknown as Row);
    } catch (err) {
      if (isMongoDuplicateKey(err)) throw new DuplicateKeyError('loanId');
      throw err;
    }
  }

  async findByLoanId(loanId: string): Promise<LoanDecision | null> {
    if (!Types.ObjectId.isValid(loanId)) return null;
    const r = await LoanDecisionModel.findOne({ loanId }).lean<Row>();
    return r ? toDecision(r) : null;
  }

  async deleteById(id: string): Promise<void> {
    if (Types.ObjectId.isValid(id)) await LoanDecisionModel.deleteOne({ _id: id });
  }
}

import { model, Schema } from 'mongoose';
import { DECISIONS } from '../../loans/types/loan.types.js';

const loanDecisionSchema = new Schema(
  {
    // Unique: the database itself guarantees at most one decision per loan.
    loanId: { type: Schema.Types.ObjectId, ref: 'LoanApplication', required: true, unique: true },
    lenderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    decision: { type: String, enum: DECISIONS, required: true },
    approvedAmount: {
      type: Number,
      default: null,
      min: 1,
      validate: { validator: (v: unknown) => v === null || Number.isInteger(v), message: '{PATH} must be a whole number' },
    },
    decisionNotes: { type: String, required: true, trim: true, maxlength: 1000 },
    riskAssessmentId: { type: Schema.Types.ObjectId, ref: 'RiskAssessment', default: null },
    decidedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: 'loanDecisions' },
);

export const LoanDecisionModel = model('LoanDecision', loanDecisionSchema);

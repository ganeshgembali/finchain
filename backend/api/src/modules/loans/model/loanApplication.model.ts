import { model, Schema } from 'mongoose';
import { LOAN_STATUSES } from '../types/loan.types.js';

const wholeRupees = { validator: Number.isInteger, message: '{PATH} must be a whole number' };
const score = { type: Number, required: true, min: 0, max: 100 };

const loanApplicationSchema = new Schema(
  {
    loanNumber: { type: String, required: true, unique: true, match: /^UF-\d{8}-[0-9A-HJKMNP-TV-Z]{8}$/ },
    borrowerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    loanProductId: { type: Schema.Types.ObjectId, ref: 'LoanProduct', required: true, index: true },
    requestedAmount: { type: Number, required: true, min: 1, max: 100_000_000, validate: wholeRupees },
    purpose: { type: String, required: true, trim: true, minlength: 3, maxlength: 500 },
    tenureMonths: { type: Number, required: true, min: 1, max: 120, validate: wholeRupees },
    applicationDate: { type: Date, required: true, default: () => new Date(), index: true },
    status: { type: String, enum: LOAN_STATUSES, required: true, default: 'SUBMITTED', index: true },
    monthlyIncome: { type: Number, required: true, min: 1, max: 100_000_000, validate: wholeRupees },
    existingMonthlyObligations: {
      type: Number,
      required: true,
      min: 0,
      max: 100_000_000,
      validate: wholeRupees,
    },
    repaymentHistoryScore: score,
    incomeStability: score,
    cashFlowVariability: score,
    // References to documents created in later milestones.
    riskAssessmentId: { type: Schema.Types.ObjectId, ref: 'RiskAssessment', default: null },
    assignedLenderId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    decisionId: { type: Schema.Types.ObjectId, ref: 'LoanDecision', default: null },
  },
  { timestamps: true, collection: 'loanApplications', optimisticConcurrency: true },
);

loanApplicationSchema.index({ borrowerId: 1, applicationDate: -1 });
loanApplicationSchema.index({ status: 1, applicationDate: -1 });

export const LoanApplicationModel = model('LoanApplication', loanApplicationSchema);

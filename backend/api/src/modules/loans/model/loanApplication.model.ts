import { model, Schema } from 'mongoose';
import { ASSESSMENT_STATUSES, DECISIONS, LOAN_STATUSES } from '../types/loan.types.js';

const wholeRupees = { validator: Number.isInteger, message: '{PATH} must be a whole number' };
const nullableWhole = {
  validator: (v: unknown) => v === null || v === undefined || Number.isInteger(v),
  message: '{PATH} must be a whole number',
};
// Scores are only ever derived from backend records; null when unavailable.
const score = { type: Number, default: null, min: 0, max: 100 };

const financialSnapshotSchema = new Schema(
  {
    monthlyRevenue: { type: Number, required: true, min: 0, validate: wholeRupees },
    monthlyBusinessExpenses: { type: Number, required: true, min: 0, validate: wholeRupees },
    existingMonthlyEmi: { type: Number, required: true, min: 0, validate: wholeRupees },
    estimatedMonthlyCashFlow: { type: Number, required: true, validate: wholeRupees },
  },
  { _id: false },
);

const cibilSchema = new Schema(
  {
    score: { type: Number, default: null, min: 300, max: 900, validate: nullableWhole },
    source: { type: String, enum: ['BORROWER_PROVIDED', 'NOT_PROVIDED'], required: true },
    verificationStatus: { type: String, enum: ['UNVERIFIED', 'NOT_PROVIDED'], required: true },
  },
  { _id: false },
);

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
    monthlyIncome: { type: Number, default: null, min: 1, max: 100_000_000, validate: nullableWhole },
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
    financialSnapshot: { type: financialSnapshotSchema, default: null },
    cibil: {
      type: cibilSchema,
      default: () => ({ score: null, source: 'NOT_PROVIDED', verificationStatus: 'NOT_PROVIDED' }),
    },
    assessmentStatus: { type: String, enum: ASSESSMENT_STATUSES, default: 'PENDING', index: true },
    assessmentMessage: { type: String, default: null, maxlength: 500 },
    assessmentUpdatedAt: { type: Date, default: null },
    decision: { type: String, enum: DECISIONS, default: null },
    approvedAmount: { type: Number, default: null, min: 1, validate: nullableWhole },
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

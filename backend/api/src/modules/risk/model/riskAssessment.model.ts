import { model, Schema } from 'mongoose';
import { RISK_CATEGORIES } from '../types/risk.types.js';

const factorSchema = new Schema(
  {
    feature: { type: String, required: true },
    label: { type: String, required: true },
    value: { type: Number, required: true },
    contribution: { type: Number, required: true },
    direction: { type: String, enum: ['INCREASES_RISK', 'DECREASES_RISK'], required: true },
    imputed: { type: Boolean, default: false },
  },
  { _id: false },
);

const riskAssessmentSchema = new Schema(
  {
    loanId: { type: Schema.Types.ObjectId, ref: 'LoanApplication', required: true },
    assessedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trigger: { type: String, enum: ['AUTOMATIC', 'MANUAL'], default: 'MANUAL' },
    defaultProbability: { type: Number, required: true, min: 0, max: 1 },
    riskCategory: { type: String, enum: RISK_CATEGORIES, required: true, index: true },
    thresholds: { medium: { type: Number, required: true }, high: { type: Number, required: true }, _id: false },
    modelVersion: { type: String, required: true, index: true },
    modelType: { type: String, required: true },
    // Plain name -> number maps validated by zod when the ML response is received.
    inputFeatures: { type: Schema.Types.Mixed, required: true },
    derivedFeatures: { type: Schema.Types.Mixed, required: true },
    featureSources: { type: Schema.Types.Mixed, default: {} },
    imputedFeatures: {
      type: [
        new Schema(
          {
            feature: { type: String, required: true },
            label: { type: String, required: true },
            imputedValue: { type: Number, required: true },
            source: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    explanation: {
      method: { type: String, required: true },
      contributionUnit: { type: String, enum: ['log-odds', 'probability'], required: true },
      baseValue: { type: Number, required: true },
      topFactors: { type: [factorSchema], default: [] },
      summary: { type: String, required: true },
      _id: false,
    },
    inputWarnings: { type: [String], default: [] },
    dataQualityWarnings: { type: [String], default: [] },
    cibil: {
      score: { type: Number, default: null },
      source: { type: String, enum: ['BORROWER_PROVIDED', 'NOT_PROVIDED'], default: 'NOT_PROVIDED' },
      verificationStatus: { type: String, enum: ['UNVERIFIED', 'NOT_PROVIDED'], default: 'NOT_PROVIDED' },
      _id: false,
    },
    recommendation: {
      amount: { type: Number, default: null },
      manualReviewRequired: { type: Boolean, default: true },
      policy: { type: String, default: null },
      policyVersion: { type: String, default: null },
      reason: { type: String, default: null },
      _id: false,
    },
    disclaimer: { type: String, required: true },
    assessedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true, collection: 'riskAssessments', minimize: false },
);

riskAssessmentSchema.index({ loanId: 1, assessedAt: -1 });

export const RiskAssessmentModel = model('RiskAssessment', riskAssessmentSchema);

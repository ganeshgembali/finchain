import { model, Schema } from 'mongoose';
import { EMPLOYMENT_TYPES } from '../types/borrower.types.js';

const wholeRupees = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of rupees',
};
const score = { type: Number, required: true, min: 0, max: 100 };

const borrowerProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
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
    employmentOrBusinessType: { type: String, enum: EMPLOYMENT_TYPES, required: true },
  },
  { timestamps: true, collection: 'borrowerProfiles', optimisticConcurrency: true },
);

export const BorrowerProfileModel = model('BorrowerProfile', borrowerProfileSchema);

import { model, Schema } from 'mongoose';
import { BUSINESS_TYPES } from '../types/borrower.types.js';

const wholeRupees = {
  validator: (v: unknown) => v === null || v === undefined || Number.isInteger(v),
  message: '{PATH} must be a whole number of rupees',
};
const money = { type: Number, required: true, min: 0, max: 100_000_000, validate: wholeRupees };
const optionalString = (max: number, match?: RegExp) => ({
  type: String,
  default: null,
  trim: true,
  maxlength: max,
  ...(match ? { match } : {}),
});

const borrowerProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    businessType: { type: String, enum: BUSINESS_TYPES, required: true },
    yearsOperating: { type: Number, default: null, min: 0, max: 100, validate: wholeRupees },
    monthlyRevenue: money,
    monthlyBusinessExpenses: money,
    existingMonthlyEmi: money,
    pan: optionalString(10, /^[A-Z]{5}\d{4}[A-Z]$/),
    gstin: optionalString(15, /^\d{2}[A-Z0-9]{13}$/),
    udyamRegistrationNumber: optionalString(19, /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/),
    addressLine1: optionalString(200),
    addressLine2: optionalString(200),
    city: optionalString(80),
    state: optionalString(80),
    postalCode: optionalString(6, /^\d{6}$/),
  },
  { timestamps: true, collection: 'borrowerProfiles', optimisticConcurrency: true },
);

export const BorrowerProfileModel = model('BorrowerProfile', borrowerProfileSchema);

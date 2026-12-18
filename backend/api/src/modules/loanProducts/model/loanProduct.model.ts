import { model, Schema } from 'mongoose';
import { PRODUCT_STATUSES } from '../types/loanProduct.types.js';

const wholeRupees = { validator: Number.isInteger, message: '{PATH} must be a whole number' };

const loanProductSchema = new Schema(
  {
    productId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9][A-Z0-9_-]{2,31}$/,
    },
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    minimumAmount: { type: Number, required: true, min: 1, validate: wholeRupees },
    maximumAmount: { type: Number, required: true, min: 1, validate: wholeRupees },
    minimumTenureMonths: { type: Number, required: true, min: 1, max: 120, validate: wholeRupees },
    maximumTenureMonths: { type: Number, required: true, min: 1, max: 120, validate: wholeRupees },
    interestRate: { type: Number, required: true, min: 0, max: 36 },
    status: { type: String, enum: PRODUCT_STATUSES, default: 'ACTIVE', index: true },
  },
  { timestamps: true, collection: 'loanProducts', optimisticConcurrency: true },
);

export const LoanProductModel = model('LoanProduct', loanProductSchema);

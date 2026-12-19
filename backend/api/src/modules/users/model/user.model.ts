import { model, Schema } from 'mongoose';
import { ROLES, USER_STATUSES } from '../types/user.types.js';

const consentSchema = new Schema(
  {
    privacyNotice: { type: Boolean, required: true },
    identityVerification: { type: Boolean, required: true },
    recordedAt: { type: Date, required: true },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Omitted (not null) when absent, so the sparse unique index ignores it.
    mobile: { type: String, match: /^[6-9]\d{9}$/ },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true, index: true },
    status: { type: String, enum: USER_STATUSES, default: 'ACTIVE', index: true },
    dateOfBirth: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    consents: { type: consentSchema, default: null },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockUntil: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: () => new Date() },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'users' },
);
userSchema.index({ mobile: 1 }, { unique: true, sparse: true });

export const UserModel = model('User', userSchema);

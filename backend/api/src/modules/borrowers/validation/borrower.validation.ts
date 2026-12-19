import { z } from 'zod';
import { inrAmount } from '../../../shared/validators.js';
import { BUSINESS_TYPES } from '../types/borrower.types.js';

// Minimal integrity checks only; interactive validation is the frontend's job.
const upper = (re: RegExp, msg: string) => z.string().trim().toUpperCase().regex(re, msg);
const optionalText = (max: number) => z.string().trim().min(1).max(max).nullable().optional();

/** Borrower business fields shared by registration and profile updates. */
export const borrowerFields = {
  businessName: z.string().trim().min(2).max(120),
  businessType: z.enum(BUSINESS_TYPES),
  yearsOperating: z.number({ error: 'must be a number' }).int().min(0).max(100).nullable().optional(),
  monthlyRevenue: inrAmount(0),
  monthlyBusinessExpenses: inrAmount(0),
  existingMonthlyEmi: inrAmount(0),
  pan: upper(/^[A-Z]{5}\d{4}[A-Z]$/, 'must be a PAN like ABCDE1234F').nullable().optional(),
  gstin: upper(/^\d{2}[A-Z0-9]{13}$/, 'must be a 15-character GSTIN').nullable().optional(),
  udyamRegistrationNumber: upper(/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/, 'must look like UDYAM-XX-00-0000000')
    .nullable()
    .optional(),
  addressLine1: optionalText(200),
  addressLine2: optionalText(200),
  city: optionalText(80),
  state: optionalText(80),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'must be a 6-digit PIN code').nullable().optional(),
};

/**
 * PUT /borrower/profile: partial update of borrower-editable fields only.
 * Unknown fields (userId, role, repaymentHistoryScore, riskScore, ...) are rejected.
 */
export const profileBody = z
  .object(borrowerFields)
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'at least one field is required');

export type ProfileBody = z.infer<typeof profileBody>;

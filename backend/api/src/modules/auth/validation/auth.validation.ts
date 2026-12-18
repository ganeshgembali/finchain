import { z } from 'zod';
import { borrowerFields } from '../../borrowers/validation/borrower.validation.js';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());

/** 10-128 characters with at least one letter and one digit. */
export const password = z
  .string()
  .min(10, 'must be at least 10 characters')
  .max(128, 'must be at most 128 characters')
  .regex(/[A-Za-z]/, 'must contain a letter')
  .regex(/\d/, 'must contain a digit');

/** Accepts 10 digits, optionally with +91/91 and spaces or hyphens; stores the 10 digits. */
const mobile = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, '').replace(/^(\+?91)(?=\d{10}$)/, ''))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'must be a 10-digit Indian mobile number'));

const dateOfBirth = z.iso
  .date({ message: 'must be a date in YYYY-MM-DD format' })
  .refine((d) => Date.parse(d) <= Date.now(), 'must not be in the future');

/**
 * OTP is handled by the frontend. These tokens are accepted for compatibility with its
 * form, then discarded: never validated, stored, logged or returned.
 */
const ignoredToken = z.string().max(4096).optional();

const commonRegistration = {
  email,
  password,
  name: z.string().trim().min(1).max(120),
  mobile: mobile.optional(),
  dateOfBirth: dateOfBirth.optional(),
  consents: z
    .object({ privacyNotice: z.boolean(), identityVerification: z.boolean() })
    .strict()
    .optional(),
  emailVerificationToken: ignoredToken,
  mobileVerificationToken: ignoredToken,
};

const borrowerRegistration = z
  .object({
    ...commonRegistration,
    role: z.literal('BORROWER'),
    ...borrowerFields,
  })
  .strict();

const lenderRegistration = z
  .object({
    ...commonRegistration,
    role: z.literal('LENDER'),
    institutionName: z.string().trim().min(2).max(160),
  })
  .strict();

/** Only BORROWER and LENDER can self-register. Unknown fields (status, userId, ...) are rejected. */
export const registerBody = z
  .discriminatedUnion('role', [borrowerRegistration, lenderRegistration], {
    error: 'role must be BORROWER or LENDER',
  })
  .transform(({ emailVerificationToken: _e, mobileVerificationToken: _m, ...rest }) => rest);

export type RegisterBody = z.infer<typeof registerBody>;

export const loginBody = z
  .object({ email, password: z.string().min(1).max(128) })
  .strict();

export const changePasswordBody = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: password })
  .strict();

import { z } from 'zod';
import { SELF_REGISTRATION_ROLES } from '../../users/types/user.types.js';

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

export const registerBody = z
  .object({
    email,
    password,
    name: z.string().trim().min(1).max(120),
    role: z.enum(SELF_REGISTRATION_ROLES),
  })
  .strict();

export const loginBody = z
  .object({ email, password: z.string().min(1).max(128) })
  .strict();

export const changePasswordBody = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: password })
  .strict();

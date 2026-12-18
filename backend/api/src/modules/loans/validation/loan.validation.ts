import { z } from 'zod';
import { isoDateTime, inrAmount, objectIdString } from '../../../shared/validators.js';
import { paginationQuery } from '../../../shared/pagination.js';
import { LOAN_SORT_FIELDS, LOAN_STATUSES } from '../types/loan.types.js';

/**
 * Only these four fields are accepted. Borrower id, status, risk data, decisions and
 * financial figures are set by the backend (financials are snapshotted from the profile).
 */
export const createLoanBody = z
  .object({
    productId: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/, 'must be a valid product identifier'),
    requestedAmount: inrAmount(1),
    purpose: z.string().trim().min(3).max(500),
    tenureMonths: z.number({ error: 'must be a number' }).int('must be a whole number').min(1).max(120),
  })
  .strict();

export const loanIdParams = z.object({ loanId: objectIdString });

export const listLoansQuery = z
  .object({
    ...paginationQuery,
    status: z.enum(LOAN_STATUSES).optional(),
    productId: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/)
      .optional(),
    from: isoDateTime.optional(),
    to: isoDateTime.optional(),
    sortBy: z.enum(LOAN_SORT_FIELDS).default('applicationDate'),
    order: z.enum(['asc', 'desc']).default('desc'),
  })
  .strict()
  .refine((q) => !q.from || !q.to || Date.parse(q.from) <= Date.parse(q.to), {
    path: ['from'],
    message: 'must not be after "to"',
  });

export type CreateLoanBody = z.infer<typeof createLoanBody>;
export type ListLoansQuery = z.infer<typeof listLoansQuery>;

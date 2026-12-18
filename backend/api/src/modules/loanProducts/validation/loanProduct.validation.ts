import { z } from 'zod';
import { inrAmount } from '../../../shared/validators.js';
import { PRODUCT_STATUSES, type LoanProductFields } from '../types/loanProduct.types.js';
import { paginationQuery } from '../../../shared/pagination.js';

export const MAX_TENURE_MONTHS = 120;

const productCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/, 'must be 3-32 characters: letters, digits, "-" or "_"');

/** Annual percentage in [0, 36] with at most two decimal places. */
const interestRate = z
  .number({ error: 'must be a number' })
  .min(0)
  .max(36)
  .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-9, 'at most 2 decimal places');

const tenure = z.number({ error: 'must be a number' }).int().min(1).max(MAX_TENURE_MONTHS);

const fields = {
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().max(500),
  minimumAmount: inrAmount(1),
  maximumAmount: inrAmount(1),
  minimumTenureMonths: tenure,
  maximumTenureMonths: tenure,
  interestRate,
  status: z.enum(PRODUCT_STATUSES),
};

export interface RangeIssue {
  path: string;
  message: string;
}

/** Cross-field rules, shared by create and by patch (applied to the merged result). */
export function productRangeIssues(
  p: Pick<
    LoanProductFields,
    'minimumAmount' | 'maximumAmount' | 'minimumTenureMonths' | 'maximumTenureMonths'
  >,
): RangeIssue[] {
  const issues: RangeIssue[] = [];
  if (p.minimumAmount > p.maximumAmount) {
    issues.push({ path: 'minimumAmount', message: 'must not exceed maximumAmount' });
  }
  if (p.minimumTenureMonths > p.maximumTenureMonths) {
    issues.push({ path: 'minimumTenureMonths', message: 'must not exceed maximumTenureMonths' });
  }
  return issues;
}

export const createProductBody = z
  .object({
    productId: productCode,
    name: fields.name,
    description: fields.description.default(''),
    minimumAmount: fields.minimumAmount,
    maximumAmount: fields.maximumAmount,
    minimumTenureMonths: fields.minimumTenureMonths,
    maximumTenureMonths: fields.maximumTenureMonths,
    interestRate: fields.interestRate,
    status: fields.status.default('ACTIVE'),
  })
  .strict()
  .superRefine((p, ctx) => {
    for (const i of productRangeIssues(p)) ctx.addIssue({ code: 'custom', path: [i.path], message: i.message });
  });

export const patchProductBody = z
  .object({
    name: fields.name,
    description: fields.description,
    minimumAmount: fields.minimumAmount,
    maximumAmount: fields.maximumAmount,
    minimumTenureMonths: fields.minimumTenureMonths,
    maximumTenureMonths: fields.maximumTenureMonths,
    interestRate: fields.interestRate,
    status: fields.status,
  })
  .partial()
  .strict()
  .refine((p) => Object.keys(p).length > 0, 'at least one field is required');

export const productParams = z.object({ productId: productCode });

export const listProductsQuery = z
  .object({ ...paginationQuery, status: z.enum(PRODUCT_STATUSES).optional() })
  .strict();

export type CreateProductBody = z.infer<typeof createProductBody>;
export type PatchProductBody = z.infer<typeof patchProductBody>;

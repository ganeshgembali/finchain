import { z } from 'zod';
import { inrAmount, score0to100 } from '../../../shared/validators.js';
import { EMPLOYMENT_TYPES } from '../types/borrower.types.js';

/** Full replacement body for PUT /borrower/profile. Unknown fields (e.g. userId) are rejected. */
export const profileBody = z
  .object({
    monthlyIncome: inrAmount(1),
    existingMonthlyObligations: inrAmount(0),
    repaymentHistoryScore: score0to100,
    incomeStability: score0to100,
    cashFlowVariability: score0to100,
    employmentOrBusinessType: z.enum(EMPLOYMENT_TYPES),
  })
  .strict();

export type ProfileBody = z.infer<typeof profileBody>;

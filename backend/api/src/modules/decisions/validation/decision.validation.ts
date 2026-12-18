import { z } from 'zod';
import { inrAmount } from '../../../shared/validators.js';

const decisionNotes = z.string().trim().min(3, 'is required (at least 3 characters)').max(1000);

/** APPROVE needs an approvedAmount; REJECT must not send one. lenderId comes from the session. */
export const decisionBody = z.discriminatedUnion(
  'decision',
  [
    z.object({ decision: z.literal('APPROVE'), approvedAmount: inrAmount(1), decisionNotes }).strict(),
    z.object({ decision: z.literal('REJECT'), decisionNotes }).strict(),
  ],
  { error: 'decision must be APPROVE or REJECT' },
);

export type DecisionBody = z.infer<typeof decisionBody>;

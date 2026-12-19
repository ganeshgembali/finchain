import { AppError } from '../../../shared/errors.js';
import type { LoanStatus } from './loan.types.js';

/**
 * Allowed loan status transitions. This is the single source of truth: every status
 * change in the system goes through `assertTransition` (and an atomic repository update).
 * HTTP clients can never set a status directly.
 */
export const LOAN_TRANSITIONS: Readonly<Record<LoanStatus, readonly LoanStatus[]>> = {
  DRAFT: ['SUBMITTED'],
  // SUBMITTED -> PENDING_LENDER_DECISION is used only when the model cannot score the
  // application (assessment NEEDS_REVIEW): it goes to a lender for manual review.
  SUBMITTED: ['ASSESSED', 'PENDING_LENDER_DECISION'],
  ASSESSED: ['PENDING_LENDER_DECISION'],
  PENDING_LENDER_DECISION: ['APPROVED', 'REJECTED'],
  APPROVED: ['ACTIVE'],
  REJECTED: [],
  ACTIVE: ['PARTIALLY_REPAID', 'FULLY_REPAID', 'ON_HOLD'],
  PARTIALLY_REPAID: ['PARTIALLY_REPAID', 'FULLY_REPAID', 'ON_HOLD'],
  FULLY_REPAID: [],
  ON_HOLD: ['ACTIVE', 'PARTIALLY_REPAID'],
};

export const canTransition = (from: LoanStatus, to: LoanStatus): boolean =>
  LOAN_TRANSITIONS[from].includes(to);

export const isTerminal = (status: LoanStatus): boolean => LOAN_TRANSITIONS[status].length === 0;

export function assertTransition(from: LoanStatus, to: LoanStatus): void {
  if (!canTransition(from, to)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot change loan status from ${from} to ${to}`, {
      from,
      to,
      allowed: LOAN_TRANSITIONS[from],
    });
  }
}

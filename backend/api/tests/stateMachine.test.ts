import { describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/errors.js';
import { LOAN_STATUSES, type LoanStatus } from '../src/modules/loans/types/loan.types.js';
import {
  LOAN_TRANSITIONS,
  assertTransition,
  canTransition,
  isTerminal,
} from '../src/modules/loans/types/loanStateMachine.js';

const VALID: [LoanStatus, LoanStatus][] = [
  ['DRAFT', 'SUBMITTED'],
  ['SUBMITTED', 'ASSESSED'],
  // Manual-review route when the model cannot score the application (assessment NEEDS_REVIEW).
  ['SUBMITTED', 'PENDING_LENDER_DECISION'],
  ['ASSESSED', 'PENDING_LENDER_DECISION'],
  ['PENDING_LENDER_DECISION', 'APPROVED'],
  ['PENDING_LENDER_DECISION', 'REJECTED'],
  ['APPROVED', 'ACTIVE'],
  ['ACTIVE', 'PARTIALLY_REPAID'],
  ['ACTIVE', 'FULLY_REPAID'],
  ['ACTIVE', 'ON_HOLD'],
  ['PARTIALLY_REPAID', 'PARTIALLY_REPAID'],
  ['PARTIALLY_REPAID', 'FULLY_REPAID'],
  ['PARTIALLY_REPAID', 'ON_HOLD'],
  ['ON_HOLD', 'ACTIVE'],
  ['ON_HOLD', 'PARTIALLY_REPAID'],
];

describe('loan state machine', () => {
  it('defines a transition entry for every status', () => {
    expect(Object.keys(LOAN_TRANSITIONS).sort()).toEqual([...LOAN_STATUSES].sort());
  });

  it.each(VALID)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
    expect(() => assertTransition(from, to)).not.toThrow();
  });

  it('rejects every transition that is not explicitly allowed', () => {
    const allowed = new Set(VALID.map(([a, b]) => `${a}>${b}`));
    for (const from of LOAN_STATUSES) {
      for (const to of LOAN_STATUSES) {
        if (allowed.has(`${from}>${to}`)) continue;
        expect(canTransition(from, to), `${from} -> ${to}`).toBe(false);
        expect(() => assertTransition(from, to)).toThrow(AppError);
      }
    }
  });

  it('forbids skipping the lender decision or approving without assessment', () => {
    expect(canTransition('SUBMITTED', 'APPROVED')).toBe(false);
    expect(canTransition('SUBMITTED', 'ACTIVE')).toBe(false);
    expect(canTransition('ASSESSED', 'APPROVED')).toBe(false);
    expect(canTransition('REJECTED', 'APPROVED')).toBe(false);
    expect(canTransition('APPROVED', 'FULLY_REPAID')).toBe(false);
  });

  it('treats REJECTED and FULLY_REPAID as terminal', () => {
    expect(isTerminal('REJECTED')).toBe(true);
    expect(isTerminal('FULLY_REPAID')).toBe(true);
    expect(isTerminal('SUBMITTED')).toBe(false);
  });

  it('reports a 409 INVALID_STATE_TRANSITION with the allowed targets', () => {
    try {
      assertTransition('SUBMITTED', 'APPROVED');
      expect.unreachable();
    } catch (e) {
      const err = e as AppError;
      expect(err.statusCode).toBe(409);
      expect(err.code).toBe('INVALID_STATE_TRANSITION');
      expect(err.details).toMatchObject({ from: 'SUBMITTED', to: 'APPROVED', allowed: ['ASSESSED', 'PENDING_LENDER_DECISION'] });
    }
  });
});

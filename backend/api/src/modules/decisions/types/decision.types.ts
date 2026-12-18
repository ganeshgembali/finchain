import type { Decision } from '../../loans/types/loan.types.js';

export interface LoanDecision {
  id: string;
  loanId: string;
  lenderId: string;
  decision: Decision;
  approvedAmount: number | null;
  decisionNotes: string;
  /** Assessment the lender had in front of them (null for manual-review applications). */
  riskAssessmentId: string | null;
  decidedAt: Date;
}

export type NewLoanDecision = Omit<LoanDecision, 'id'>;

export interface LoanDecisionRepository {
  /** Throws DuplicateKeyError('loanId'): a loan can only ever have one decision. */
  create(data: NewLoanDecision): Promise<LoanDecision>;
  findByLoanId(loanId: string): Promise<LoanDecision | null>;
  /** Used only to undo a decision that lost a concurrent status change. */
  deleteById(id: string): Promise<void>;
}

export interface LoanDecisionDto extends Omit<LoanDecision, 'decidedAt' | 'lenderId' | 'id'> {
  decisionId: string;
  decidedBy: string;
  decidedAt: string;
}

export const toDecisionDto = (d: LoanDecision): LoanDecisionDto => ({
  decisionId: d.id,
  loanId: d.loanId,
  decision: d.decision,
  approvedAmount: d.approvedAmount,
  decisionNotes: d.decisionNotes,
  riskAssessmentId: d.riskAssessmentId,
  decidedBy: d.lenderId,
  decidedAt: d.decidedAt.toISOString(),
});

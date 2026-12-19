import { riskSummary, type RiskService } from '../../risk/service/risk.service.js';
import type { CreateLoanBody } from '../validation/loan.validation.js';
import type { Actor, LoanService } from './loan.service.js';

/**
 * POST /loans: save the application first (so an ML outage cannot lose it), then run the
 * risk assessment as an internal call. The frontend never has to call /assess.
 */
export function createLoanSubmissionService(loans: LoanService, risk: RiskService) {
  return {
    async submit(actor: Actor, input: CreateLoanBody, requestId?: string) {
      const saved = await loans.submit(actor.userId, input);
      const outcome = await risk.assessAfterSubmission(actor, saved.id, requestId);
      const loan = await loans.getForActor(actor, saved.id);
      return {
        ...loan,
        risk: outcome.risk ? riskSummary(outcome.risk) : null,
        // Present only when the application reached PENDING_LENDER_DECISION (assessment done).
        ...(outcome.blockchain ? { blockchain: outcome.blockchain } : {}),
      };
    },
  };
}

export type LoanSubmissionService = ReturnType<typeof createLoanSubmissionService>;

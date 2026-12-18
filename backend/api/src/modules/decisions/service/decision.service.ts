import type { Logger } from 'pino';
import type { LoanBlockchainView } from '../../blockchain/types/blockchain.types.js';
import { AppError, DuplicateKeyError } from '../../../shared/errors.js';
import type { Actor, LoanService } from '../../loans/service/loan.service.js';
import { assertTransition } from '../../loans/types/loanStateMachine.js';
import { toDecisionDto, type LoanDecisionRepository } from '../types/decision.types.js';
import type { DecisionBody } from '../validation/decision.validation.js';

export interface DecisionServiceDeps {
  decisions: LoanDecisionRepository;
  loans: LoanService;
  /** Optional absolute ceiling (LENDER_MAX_APPROVAL_AMOUNT). */
  maxApprovalAmount?: number | undefined;
  /**
   * Records the saved decision on-chain. Must never throw: the database decision stands even
   * when the blockchain is unavailable (it can be retried later).
   */
  recordOnChain?: ((loanId: string) => Promise<LoanBlockchainView>) | undefined;
  logger: Logger;
}

const ALREADY_DECIDED = () =>
  new AppError(409, 'DECISION_ALREADY_RECORDED', 'A decision has already been recorded for this loan');

export function createDecisionService({ decisions, loans, maxApprovalAmount, recordOnChain, logger }: DecisionServiceDeps) {
  return {
    /**
     * Records the lender's decision and moves the loan PENDING_LENDER_DECISION -> APPROVED/REJECTED.
     * Approval is not disbursement: the loan does not become ACTIVE here.
     *
     * Shared queue: any lender who can see a pending application may decide it. The unique
     * index on loanDecisions.loanId plus a version-checked status update make the first decision
     * win; concurrent or repeated attempts get 409. The deciding lender is assigned to the loan.
     */
    async decide(actor: Actor, loanId: string, input: DecisionBody) {
      const loan = await loans.getForActor(actor, loanId); // 404 when not visible to this lender
      if (loan.decisionId) throw ALREADY_DECIDED();
      const target = input.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
      assertTransition(loan.status, target); // 409 unless PENDING_LENDER_DECISION

      let approvedAmount: number | null = null;
      if (input.decision === 'APPROVE') {
        const ceiling = Math.min(loan.requestedAmount, maxApprovalAmount ?? Number.POSITIVE_INFINITY);
        if (input.approvedAmount > ceiling) {
          throw new AppError(422, 'APPROVED_AMOUNT_TOO_HIGH', `approvedAmount must not exceed ${ceiling}`, [
            { field: 'approvedAmount', message: `must not exceed ${ceiling}`, max: ceiling },
          ]);
        }
        approvedAmount = input.approvedAmount;
      }

      let record;
      try {
        record = await decisions.create({
          loanId: loan.id,
          lenderId: actor.userId,
          decision: input.decision,
          approvedAmount,
          decisionNotes: input.decisionNotes,
          riskAssessmentId: loan.riskAssessmentId,
          decidedAt: new Date(),
        });
      } catch (err) {
        if (err instanceof DuplicateKeyError) throw ALREADY_DECIDED();
        throw err;
      }

      let updated;
      try {
        updated = await loans.changeStatus(loan.id, target, {
          extras: {
            decisionId: record.id,
            decision: input.decision,
            approvedAmount,
            assignedLenderId: actor.userId,
          },
          expectedVersion: loan.version,
        });
      } catch (err) {
        await decisions.deleteById(record.id).catch((e) => logger.error({ err: e }, 'Could not remove orphan decision'));
        throw err;
      }
      logger.info({ loanId: loan.id, decision: input.decision, lenderId: actor.userId }, 'Lender decision recorded');
      const chain = recordOnChain ? { blockchain: await recordOnChain(loan.id) } : {};
      return { ...toDecisionDto(record), status: updated.status, ...chain };
    },
  };
}

export type DecisionService = ReturnType<typeof createDecisionService>;

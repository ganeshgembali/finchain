import type { Logger } from 'pino';
import type { MlClient, MlFeatures } from '../../../integrations/ml/ml.types.js';
import { AppError } from '../../../shared/errors.js';
import type { Actor, LoanService } from '../../loans/service/loan.service.js';
import { assertTransition } from '../../loans/types/loanStateMachine.js';
import { toRiskDto, type RiskAssessmentRepository } from '../types/risk.types.js';

export interface RiskServiceDeps {
  risk: RiskAssessmentRepository;
  loans: LoanService;
  /** Undefined when ML_SERVICE_TOKEN is not configured. */
  ml?: MlClient | undefined;
  logger: Logger;
}

export function createRiskService({ risk, loans, ml, logger }: RiskServiceDeps) {
  return {
    /**
     * Runs the ML model on the loan's stored inputs, saves the result and moves the loan
     * SUBMITTED -> ASSESSED -> PENDING_LENDER_DECISION. The model never approves or rejects:
     * the lender decides in a later step.
     */
    async assess(actor: Actor, loanId: string, requestId?: string) {
      const loan = await loans.getForActor(actor, loanId); // 404 when the caller cannot see it
      assertTransition(loan.status, 'ASSESSED'); // 409 unless the loan is SUBMITTED
      if (!ml) {
        throw new AppError(503, 'ML_NOT_CONFIGURED', 'The risk assessment service is not configured on this server');
      }

      const features: MlFeatures = {
        monthlyIncome: loan.monthlyIncome,
        existingMonthlyObligations: loan.existingMonthlyObligations,
        requestedAmount: loan.requestedAmount,
        tenureMonths: loan.tenureMonths,
        repaymentHistoryScore: loan.repaymentHistoryScore,
        incomeStability: loan.incomeStability,
        cashFlowVariability: loan.cashFlowVariability,
      };
      const prediction = await ml.predict(features, requestId ? { requestId } : {});

      const record = await risk.create({
        loanId: loan.id,
        assessedBy: actor.userId,
        defaultProbability: prediction.assessment.defaultProbability,
        riskCategory: prediction.assessment.riskCategory,
        thresholds: prediction.assessment.thresholds,
        modelVersion: prediction.assessment.modelVersion,
        modelType: prediction.assessment.modelType,
        inputFeatures: prediction.inputFeatures,
        derivedFeatures: prediction.derivedFeatures,
        explanation: prediction.explanation,
        inputWarnings: prediction.inputWarnings,
        disclaimer: prediction.disclaimer,
        assessedAt: new Date(),
      });

      try {
        // expectedVersion makes a concurrent assessment of the same loan lose with a 409.
        await loans.changeStatus(loan.id, 'ASSESSED', {
          extras: { riskAssessmentId: record.id },
          expectedVersion: loan.version,
        });
      } catch (err) {
        await risk.deleteById(record.id).catch((e) => logger.error({ err: e }, 'Could not remove orphan assessment'));
        throw err;
      }
      const updated = await loans.changeStatus(loan.id, 'PENDING_LENDER_DECISION');
      logger.info({ loanId: loan.id, category: record.riskCategory, modelVersion: record.modelVersion }, 'Loan assessed');
      return { ...toRiskDto(record), loanStatus: updated.status };
    },

    /** Latest assessment for a loan the caller is allowed to see. */
    async getLatest(actor: Actor, loanId: string) {
      await loans.getForActor(actor, loanId);
      const record = await risk.findLatestByLoanId(loanId);
      if (!record) throw new AppError(404, 'RISK_NOT_FOUND', 'This loan has not been assessed yet');
      return toRiskDto(record);
    },
  };
}

export type RiskService = ReturnType<typeof createRiskService>;

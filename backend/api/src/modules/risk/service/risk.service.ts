import type { Logger } from 'pino';
import type { LoanBlockchainView } from '../../blockchain/types/blockchain.types.js';
import type { MlClient } from '../../../integrations/ml/ml.types.js';
import { AppError } from '../../../shared/errors.js';
import type { Actor, LoanService } from '../../loans/service/loan.service.js';
import type { AssessmentStatus, LoanDto, LoanStatus } from '../../loans/types/loan.types.js';
import { assertTransition } from '../../loans/types/loanStateMachine.js';
import {
  toRiskDto,
  type AssessmentTrigger,
  type RiskAssessmentDto,
  type RiskAssessmentRepository,
} from '../types/risk.types.js';
import { prepareFeatures } from './featurePreparation.js';
import { recommendAmount, type RecommendationConfig } from './recommendation.js';

export interface RiskServiceDeps {
  risk: RiskAssessmentRepository;
  loans: LoanService;
  /** Undefined when ML_SERVICE_TOKEN is not configured. */
  ml?: MlClient | undefined;
  recommendation: RecommendationConfig;
  /** Anchors the application on-chain once it is ready for a lender. Must never throw. */
  anchor?: ((loanId: string) => Promise<LoanBlockchainView>) | undefined;
  logger: Logger;
}

export interface AssessmentOutcome {
  loanId: string;
  assessmentStatus: AssessmentStatus;
  assessmentMessage: string | null;
  loanStatus: LoanStatus;
  risk: RiskAssessmentDto | null;
  /** Present when the application reached PENDING_LENDER_DECISION in this call. */
  blockchain?: LoanBlockchainView;
}

/** Compact view returned with POST /loans and in lender lists. */
export const riskSummary = (r: RiskAssessmentDto) => ({
  id: r.id,
  defaultProbability: r.defaultProbability,
  riskCategory: r.riskCategory,
  modelVersion: r.modelVersion,
  modelType: r.modelType,
  imputedFeatures: r.imputedFeatures.map((f) => f.feature),
  recommendation: r.recommendation,
  assessedAt: r.assessedAt,
});

export function createRiskService({ risk, loans, ml, recommendation, anchor, logger }: RiskServiceDeps) {
  /**
   * Anchoring happens exactly here, once per assessment that reaches PENDING_LENDER_DECISION
   * (never on reads). The blockchain service is idempotent and never throws.
   */
  const anchorIfEnabled = async (loanId: string) => (anchor ? { blockchain: await anchor(loanId) } : {});

  /** The model cannot score this application: send it to a lender for manual review. */
  async function routeToManualReview(loan: LoanDto, message: string): Promise<AssessmentOutcome> {
    const updated = await loans.changeStatus(loan.id, 'PENDING_LENDER_DECISION', {
      extras: { assessmentStatus: 'NEEDS_REVIEW', assessmentMessage: message },
      expectedVersion: loan.version,
    });
    logger.info({ loanId: loan.id }, 'Loan routed to manual review');
    return {
      loanId: loan.id,
      assessmentStatus: 'NEEDS_REVIEW',
      assessmentMessage: message,
      loanStatus: updated.status,
      risk: null,
      ...(await anchorIfEnabled(loan.id)),
    };
  }

  async function assessLoan(
    actor: Actor,
    loanId: string,
    opts: { trigger: AssessmentTrigger; requestId?: string | undefined },
  ): Promise<AssessmentOutcome> {
    const loan = await loans.getForActor(actor, loanId); // 404 when the caller cannot see it
    assertTransition(loan.status, 'ASSESSED'); // 409 unless the loan is SUBMITTED

    const prep = prepareFeatures(loan);
    if (!prep.ok) return routeToManualReview(loan, `${prep.code}: ${prep.message}`);

    if (!ml) {
      const message = 'ML_NOT_CONFIGURED: the risk assessment service is not configured on this server';
      await loans.setAssessment(loan.id, 'FAILED', message);
      throw new AppError(503, 'ML_NOT_CONFIGURED', 'The risk assessment service is not configured on this server');
    }

    let prediction;
    try {
      prediction = await ml.predict(prep.features, opts.requestId ? { requestId: opts.requestId } : {});
    } catch (err) {
      if (err instanceof AppError && err.code === 'ML_INPUT_REJECTED') {
        return routeToManualReview(loan, `ML_INPUT_REJECTED: ${err.message}`);
      }
      const code = err instanceof AppError ? err.code : 'ML_ERROR';
      await loans.setAssessment(loan.id, 'FAILED', `${code}: ${err instanceof Error ? err.message : 'assessment failed'}`);
      throw err;
    }

    const snap = loan.financialSnapshot!; // guaranteed by prepareFeatures
    const record = await risk.create({
      loanId: loan.id,
      assessedBy: actor.userId,
      trigger: opts.trigger,
      defaultProbability: prediction.assessment.defaultProbability,
      riskCategory: prediction.assessment.riskCategory,
      thresholds: prediction.assessment.thresholds,
      modelVersion: prediction.assessment.modelVersion,
      modelType: prediction.assessment.modelType,
      inputFeatures: prediction.inputFeatures,
      derivedFeatures: prediction.derivedFeatures,
      featureSources: prep.sources,
      imputedFeatures: prediction.imputedFeatures,
      explanation: prediction.explanation,
      inputWarnings: prediction.inputWarnings,
      dataQualityWarnings: prep.warnings,
      cibil: loan.cibil,
      recommendation: recommendAmount(
        {
          requestedAmount: loan.requestedAmount,
          tenureMonths: loan.tenureMonths,
          estimatedMonthlyCashFlow: snap.estimatedMonthlyCashFlow,
          existingMonthlyEmi: snap.existingMonthlyEmi,
          riskCategory: prediction.assessment.riskCategory,
        },
        recommendation,
      ),
      disclaimer: prediction.disclaimer,
      assessedAt: new Date(),
    });

    try {
      // expectedVersion makes a concurrent assessment of the same loan lose with a 409.
      await loans.changeStatus(loan.id, 'ASSESSED', {
        extras: { riskAssessmentId: record.id, assessmentStatus: 'COMPLETED', assessmentMessage: null },
        expectedVersion: loan.version,
      });
    } catch (err) {
      await risk.deleteById(record.id).catch((e) => logger.error({ err: e }, 'Could not remove orphan assessment'));
      throw err;
    }
    const updated = await loans.changeStatus(loan.id, 'PENDING_LENDER_DECISION');
    logger.info({ loanId: loan.id, category: record.riskCategory, modelVersion: record.modelVersion, trigger: opts.trigger }, 'Loan assessed');
    return {
      loanId: loan.id,
      assessmentStatus: 'COMPLETED',
      assessmentMessage: null,
      loanStatus: updated.status,
      risk: toRiskDto(record),
      ...(await anchorIfEnabled(loan.id)),
    };
  }

  return {
    /**
     * Manual (re)assessment by a lender/admin, e.g. after the ML service was down.
     * Errors propagate (503 ML_UNAVAILABLE, 409 if not SUBMITTED, ...).
     */
    assess(actor: Actor, loanId: string, requestId?: string) {
      return assessLoan(actor, loanId, { trigger: 'MANUAL', requestId });
    },

    /**
     * Called right after a loan is saved. Never throws: failures are recorded on the loan
     * (assessmentStatus FAILED) and the application stays SUBMITTED for a later retry.
     */
    async assessAfterSubmission(actor: Actor, loanId: string, requestId?: string): Promise<AssessmentOutcome> {
      try {
        return await assessLoan(actor, loanId, { trigger: 'AUTOMATIC', requestId });
      } catch (err) {
        logger.warn({ loanId, code: err instanceof AppError ? err.code : 'ERROR' }, 'Automatic assessment did not complete');
        const current = await loans.findRaw(loanId);
        if (current && current.assessmentStatus === 'PENDING') {
          await loans.setAssessment(loanId, 'FAILED', err instanceof Error ? err.message : 'Assessment failed');
        }
        const latest = await loans.findRaw(loanId);
        return {
          loanId,
          assessmentStatus: latest?.assessmentStatus ?? 'FAILED',
          assessmentMessage: latest?.assessmentMessage ?? null,
          loanStatus: latest?.status ?? 'SUBMITTED',
          risk: null,
        };
      }
    },

    /** Latest assessment for a loan the caller is allowed to see. */
    async getLatest(actor: Actor, loanId: string) {
      const loan = await loans.getForActor(actor, loanId);
      const record = await risk.findLatestByLoanId(loanId);
      if (!record) {
        throw new AppError(404, 'RISK_NOT_FOUND', 'This loan has no risk assessment', {
          assessmentStatus: loan.assessmentStatus,
          assessmentMessage: loan.assessmentMessage,
        });
      }
      return toRiskDto(record);
    },
  };
}

export type RiskService = ReturnType<typeof createRiskService>;

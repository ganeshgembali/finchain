import type { RequestHandler } from 'express';
import { sendSuccess } from '../../../shared/response.js';
import type { RiskService } from '../service/risk.service.js';

export function createRiskController(service: RiskService) {
  /**
   * COMPLETED: the stored assessment (top-level, as before) plus loanStatus/assessmentStatus.
   * NEEDS_REVIEW: { loanId, assessmentStatus, assessmentMessage, loanStatus, risk: null }.
   */
  const assess: RequestHandler = async (req, res) => {
    const outcome = await service.assess(req.auth!, res.locals.validated.params.loanId, res.locals.requestId as string | undefined);
    if (outcome.risk) {
      sendSuccess(
        res,
        {
          ...outcome.risk,
          loanStatus: outcome.loanStatus,
          assessmentStatus: outcome.assessmentStatus,
          ...(outcome.blockchain ? { blockchain: outcome.blockchain } : {}),
        },
        200,
        'Risk assessment completed. A lender must still decide on the loan.',
      );
    } else {
      sendSuccess(res, outcome, 200, 'The model could not score this application; it was routed to manual lender review.');
    }
  };
  const get: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getLatest(req.auth!, res.locals.validated.params.loanId));
  };
  return { assess, get };
}

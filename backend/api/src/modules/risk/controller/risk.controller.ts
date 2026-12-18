import type { RequestHandler } from 'express';
import { sendSuccess } from '../../../shared/response.js';
import type { RiskService } from '../service/risk.service.js';

export function createRiskController(service: RiskService) {
  const assess: RequestHandler = async (req, res) => {
    const data = await service.assess(req.auth!, res.locals.validated.params.loanId, res.locals.requestId as string | undefined);
    sendSuccess(res, data, 200, 'Risk assessment completed. A lender must still decide on the loan.');
  };
  const get: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getLatest(req.auth!, res.locals.validated.params.loanId));
  };
  return { assess, get };
}

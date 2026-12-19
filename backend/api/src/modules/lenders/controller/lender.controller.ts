import type { RequestHandler } from 'express';
import { sendPaginated, sendSuccess } from '../../../shared/response.js';
import type { DecisionService } from '../../decisions/service/decision.service.js';
import type { LenderService } from '../service/lender.service.js';

export function createLenderController(service: LenderService, decisions: DecisionService) {
  const applications: RequestHandler = async (req, res) => {
    const { items, meta } = await service.applications(req.auth!, res.locals.validated.query);
    sendPaginated(res, items, meta);
  };
  const dashboard: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.dashboard(req.auth!));
  };
  const decide: RequestHandler = async (req, res) => {
    // lenderId comes from the session, never from the body.
    const result = await decisions.decide(req.auth!, res.locals.validated.params.loanId, req.body);
    sendSuccess(res, result, 200, result.decision === 'APPROVE' ? 'Loan approved' : 'Loan rejected');
  };
  return { applications, dashboard, decide };
}

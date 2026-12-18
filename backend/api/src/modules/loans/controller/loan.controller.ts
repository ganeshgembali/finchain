import type { RequestHandler } from 'express';
import { sendPaginated, sendSuccess } from '../../../shared/response.js';
import type { LoanService } from '../service/loan.service.js';

export function createLoanController(service: LoanService) {
  const create: RequestHandler = async (req, res) => {
    // borrowerId comes from the verified session, never from the body.
    sendSuccess(res, await service.submit(req.auth!.userId, req.body), 201, 'Loan application submitted');
  };
  const list: RequestHandler = async (req, res) => {
    const { items, meta } = await service.list(req.auth!, res.locals.validated.query);
    sendPaginated(res, items, meta);
  };
  const get: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getForActor(req.auth!, res.locals.validated.params.loanId));
  };
  return { create, list, get };
}

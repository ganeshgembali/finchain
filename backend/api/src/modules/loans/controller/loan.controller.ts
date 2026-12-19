import type { RequestHandler } from 'express';
import { sendPaginated, sendSuccess } from '../../../shared/response.js';
import type { LoanService } from '../service/loan.service.js';
import type { LoanSubmissionService } from '../service/loanSubmission.service.js';

export function createLoanController(service: LoanService, submission: LoanSubmissionService) {
  const create: RequestHandler = async (req, res) => {
    // borrowerId comes from the verified session, never from the body.
    const loan = await submission.submit(req.auth!, req.body, res.locals.requestId as string | undefined);
    const message =
      loan.assessmentStatus === 'COMPLETED'
        ? 'Loan application submitted and assessed'
        : loan.assessmentStatus === 'NEEDS_REVIEW'
          ? 'Loan application submitted; routed to manual lender review'
          : 'Loan application submitted; risk assessment did not complete and can be retried';
    sendSuccess(res, loan, 201, message);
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

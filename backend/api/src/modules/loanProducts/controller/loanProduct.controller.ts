import type { RequestHandler } from 'express';
import { sendPaginated, sendSuccess } from '../../../shared/response.js';
import type { LoanProductService } from '../service/loanProduct.service.js';

export function createLoanProductController(service: LoanProductService) {
  const list: RequestHandler = async (req, res) => {
    const { items, meta } = await service.list(req.auth!.role, res.locals.validated.query);
    sendPaginated(res, items, meta);
  };
  const get: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.get(req.auth!.role, res.locals.validated.params.productId));
  };
  const create: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.create(req.body), 201, 'Loan product created');
  };
  const update: RequestHandler = async (req, res) => {
    sendSuccess(
      res,
      await service.update(res.locals.validated.params.productId, req.body),
      200,
      'Loan product updated',
    );
  };
  return { list, get, create, update };
}

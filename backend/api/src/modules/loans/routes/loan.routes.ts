import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import type { createLoanController } from '../controller/loan.controller.js';
import { createLoanBody, listLoansQuery, loanIdParams } from '../validation/loan.validation.js';

export function createLoanRouter(
  c: ReturnType<typeof createLoanController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);
  router.post('/', authorize('BORROWER'), validate({ body: createLoanBody }), c.create);
  router.get('/', validate({ query: listLoansQuery }), c.list);
  router.get('/:loanId', validate({ params: loanIdParams }), c.get);
  return router;
}

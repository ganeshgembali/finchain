import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import { decisionBody } from '../../decisions/validation/decision.validation.js';
import { listLoansQuery, loanIdParams } from '../../loans/validation/loan.validation.js';
import type { createLenderController } from '../controller/lender.controller.js';

export function createLenderRouter(
  c: ReturnType<typeof createLenderController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate, authorize('LENDER', 'ADMIN'));
  router.get('/applications', validate({ query: listLoansQuery }), c.applications);
  router.get('/dashboard', c.dashboard);
  router.patch(
    '/applications/:loanId/decision',
    validate({ params: loanIdParams, body: decisionBody }),
    c.decide,
  );
  return router;
}

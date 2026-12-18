import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import { loanIdParams } from '../../loans/validation/loan.validation.js';
import type { createRiskController } from '../controller/risk.controller.js';

/**
 * Mounted at /loans before the loan router. Authentication is applied per route (not with
 * router.use) so that unrelated /loans paths fall through to the loan router untouched.
 */
export function createRiskRouter(
  c: ReturnType<typeof createRiskController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.post('/:loanId/assess', authenticate, authorize('LENDER', 'ADMIN'), validate({ params: loanIdParams }), c.assess);
  router.get('/:loanId/risk', authenticate, validate({ params: loanIdParams }), c.get);
  return router;
}

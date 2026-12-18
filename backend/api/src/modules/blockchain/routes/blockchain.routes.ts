import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import { loanIdParams } from '../../loans/validation/loan.validation.js';
import type { createBlockchainController } from '../controller/blockchain.controller.js';

/**
 * Mounted at /loans before the loan router (like the risk router), with per-route auth so
 * other /loans paths fall through. Borrowers only reach their own loans and lenders only loans
 * they can see: the service returns 404 otherwise.
 */
export function createBlockchainRouter(
  c: ReturnType<typeof createBlockchainController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const roles = authorize('BORROWER', 'LENDER', 'ADMIN');
  router.get('/:loanId/blockchain', authenticate, roles, validate({ params: loanIdParams }), c.status);
  router.post('/:loanId/blockchain/retry', authenticate, roles, validate({ params: loanIdParams }), c.retry);
  return router;
}

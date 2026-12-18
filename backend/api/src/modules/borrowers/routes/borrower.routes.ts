import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import type { createBorrowerController } from '../controller/borrower.controller.js';
import { profileBody } from '../validation/borrower.validation.js';

export function createBorrowerRouter(
  c: ReturnType<typeof createBorrowerController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate, authorize('BORROWER'));
  router.get('/profile', c.getProfile);
  router.put('/profile', validate({ body: profileBody }), c.putProfile);
  router.get('/dashboard', c.getDashboard);
  return router;
}

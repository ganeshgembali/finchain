import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import type { createIdentityController } from '../controller/identity.controller.js';
import { verifyIdentityBody } from '../validation/identity.validation.js';

export function createIdentityRouter(
  controller: ReturnType<typeof createIdentityController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/credential', controller.getCredential);
  router.get('/status', controller.getStatus);
  // Auditor-facing: verifies any credential by id or by presented document.
  router.post(
    '/verify',
    authorize('AUDITOR', 'ADMIN'),
    validate({ body: verifyIdentityBody }),
    controller.verify,
  );
  return router;
}

import { Router, type RequestHandler } from 'express';
import { validate } from '../../../middleware/validate.js';
import { requireTrustedOrigin } from '../../../middleware/trustedOrigin.js';
import type { createAuthController } from '../controller/auth.controller.js';
import { changePasswordBody, loginBody, registerBody } from '../validation/auth.validation.js';

export interface AuthRouterDeps {
  controller: ReturnType<typeof createAuthController>;
  authenticate: RequestHandler;
  authRateLimiter: RequestHandler;
  allowedOrigins: string[];
}

export function createAuthRouter({
  controller,
  authenticate,
  authRateLimiter,
  allowedOrigins,
}: AuthRouterDeps): Router {
  const router = Router();
  const trusted = requireTrustedOrigin(allowedOrigins);

  router.post('/register', authRateLimiter, validate({ body: registerBody }), controller.register);
  router.post('/login', authRateLimiter, validate({ body: loginBody }), controller.login);
  router.post('/refresh', trusted, authRateLimiter, controller.refresh);
  router.post('/logout', trusted, controller.logout);
  router.get('/me', authenticate, controller.me);
  router.post(
    '/change-password',
    authenticate,
    authRateLimiter,
    validate({ body: changePasswordBody }),
    controller.changePassword,
  );
  return router;
}

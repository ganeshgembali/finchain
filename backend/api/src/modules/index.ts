import { Router } from 'express';
import type { Container } from '../container.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { createAuthController } from './auth/controller/auth.controller.js';
import { createAuthRouter } from './auth/routes/auth.routes.js';
import { createHealthRouter } from './health/routes/health.routes.js';
import { createHealthService, type HealthDeps } from './health/service/health.service.js';
import { createIdentityController } from './identity/controller/identity.controller.js';
import { createIdentityRouter } from './identity/routes/identity.routes.js';

/** Registers every business module under the versioned API router. */
export function createApiRouter(container: Container, health: HealthDeps): Router {
  const { config, auth, identity, authenticate } = container;
  const router = Router();

  router.use('/health', createHealthRouter(createHealthService(health)));
  router.use(
    '/auth',
    createAuthRouter({
      controller: createAuthController(auth, config),
      authenticate,
      authRateLimiter: createAuthRateLimiter(config),
      allowedOrigins: config.CORS_ORIGINS,
    }),
  );
  router.use('/identity', createIdentityRouter(createIdentityController(identity), authenticate));
  // Further modules (borrowers, loans, ...) are mounted here.
  return router;
}

import { Router } from 'express';
import { createHealthRouter } from './health/routes/health.routes.js';
import { createHealthService, type HealthDeps } from './health/service/health.service.js';

/** Registers every business module under the versioned API router. */
export function createApiRouter(deps: HealthDeps): Router {
  const router = Router();
  router.use('/health', createHealthRouter(createHealthService(deps)));
  // Future modules (auth, identity, loans, ...) are mounted here.
  return router;
}

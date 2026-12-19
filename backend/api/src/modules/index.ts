import { Router } from 'express';
import type { Container } from '../container.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { createAuthController } from './auth/controller/auth.controller.js';
import { createAuthRouter } from './auth/routes/auth.routes.js';
import { createBlockchainController } from './blockchain/controller/blockchain.controller.js';
import { createBlockchainRouter } from './blockchain/routes/blockchain.routes.js';
import { createBorrowerController } from './borrowers/controller/borrower.controller.js';
import { createBorrowerRouter } from './borrowers/routes/borrower.routes.js';
import { createLenderController } from './lenders/controller/lender.controller.js';
import { createLenderRouter } from './lenders/routes/lender.routes.js';
import { createLoanProductController } from './loanProducts/controller/loanProduct.controller.js';
import { createLoanProductRouter } from './loanProducts/routes/loanProduct.routes.js';
import { createLoanController } from './loans/controller/loan.controller.js';
import { createLoanRouter } from './loans/routes/loan.routes.js';
import { createRiskController } from './risk/controller/risk.controller.js';
import { createRiskRouter } from './risk/routes/risk.routes.js';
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
  router.use(
    '/borrower',
    createBorrowerRouter(
      createBorrowerController(container.borrowers, container.borrowerDashboard),
      authenticate,
    ),
  );
  router.use(
    '/lender',
    createLenderRouter(createLenderController(container.lenders, container.decisions), authenticate),
  );
  router.use(
    '/loan-products',
    createLoanProductRouter(createLoanProductController(container.loanProducts), authenticate),
  );
  // Risk routes (/loans/:id/assess, /loans/:id/risk) come first; other /loans paths fall through.
  router.use('/loans', createRiskRouter(createRiskController(container.risk), authenticate));
  router.use('/loans', createBlockchainRouter(createBlockchainController(container.blockchain), authenticate));
  router.use('/loans', createLoanRouter(createLoanController(container.loans, container.loanSubmission), authenticate));
  // Further modules (borrowers, loans, ...) are mounted here.
  return router;
}

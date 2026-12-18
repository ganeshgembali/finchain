import type { Logger } from 'pino';
import type { Config } from './config/env.js';
import { createAuthenticate } from './middleware/authenticate.js';
import { MongoRefreshTokenRepository } from './modules/auth/repository/refreshToken.mongo.repository.js';
import { createAuthService } from './modules/auth/service/auth.service.js';
import { argon2idHasher, type PasswordHasher } from './modules/auth/service/password.service.js';
import { createTokenService } from './modules/auth/service/token.service.js';
import type { RefreshTokenRepository } from './modules/auth/types/auth.types.js';
import { MongoCredentialRepository } from './modules/identity/repository/credential.mongo.repository.js';
import { createKeyring } from './modules/identity/service/keyring.js';
import { createIdentityService } from './modules/identity/service/identity.service.js';
import type { CredentialRepository } from './modules/identity/types/identity.types.js';
import { MongoBorrowerProfileRepository } from './modules/borrowers/repository/borrowerProfile.mongo.repository.js';
import { createBorrowerService } from './modules/borrowers/service/borrower.service.js';
import { createBorrowerDashboardService } from './modules/borrowers/service/borrowerDashboard.service.js';
import type { BorrowerProfileRepository } from './modules/borrowers/types/borrower.types.js';
import { createMlClient } from './integrations/ml/ml.client.js';
import type { MlClient } from './integrations/ml/ml.types.js';
import { MongoRiskAssessmentRepository } from './modules/risk/repository/riskAssessment.mongo.repository.js';
import { createRiskService } from './modules/risk/service/risk.service.js';
import type { RiskAssessmentRepository } from './modules/risk/types/risk.types.js';
import { MongoLoanDecisionRepository } from './modules/decisions/repository/loanDecision.mongo.repository.js';
import { createDecisionService } from './modules/decisions/service/decision.service.js';
import type { LoanDecisionRepository } from './modules/decisions/types/decision.types.js';
import { MongoLenderProfileRepository } from './modules/lenders/repository/lenderProfile.mongo.repository.js';
import type { LenderProfileRepository } from './modules/lenders/types/lender.types.js';
import { createLoanSubmissionService } from './modules/loans/service/loanSubmission.service.js';
import { createLenderService } from './modules/lenders/service/lender.service.js';
import { MongoLoanProductRepository } from './modules/loanProducts/repository/loanProduct.mongo.repository.js';
import { createLoanProductService } from './modules/loanProducts/service/loanProduct.service.js';
import type { LoanProductRepository } from './modules/loanProducts/types/loanProduct.types.js';
import { MongoLoanRepository } from './modules/loans/repository/loan.mongo.repository.js';
import { createLoanService } from './modules/loans/service/loan.service.js';
import type { LoanRepository } from './modules/loans/types/loan.types.js';
import { MongoUserRepository } from './modules/users/repository/user.mongo.repository.js';
import type { UserRepository } from './modules/users/types/user.types.js';

export interface Repositories {
  users: UserRepository;
  refreshTokens: RefreshTokenRepository;
  credentials: CredentialRepository;
  borrowerProfiles: BorrowerProfileRepository;
  loanProducts: LoanProductRepository;
  loans: LoanRepository;
  riskAssessments: RiskAssessmentRepository;
  lenderProfiles: LenderProfileRepository;
  loanDecisions: LoanDecisionRepository;
}

export const createMongoRepositories = (): Repositories => ({
  users: new MongoUserRepository(),
  refreshTokens: new MongoRefreshTokenRepository(),
  credentials: new MongoCredentialRepository(),
  borrowerProfiles: new MongoBorrowerProfileRepository(),
  loanProducts: new MongoLoanProductRepository(),
  loans: new MongoLoanRepository(),
  riskAssessments: new MongoRiskAssessmentRepository(),
  lenderProfiles: new MongoLenderProfileRepository(),
  loanDecisions: new MongoLoanDecisionRepository(),
});

export function createContainer(opts: {
  config: Config;
  logger: Logger;
  repositories: Repositories;
  hasher?: PasswordHasher;
  /** Override the ML client (tests). By default one is built from ML_SERVICE_URL/TOKEN. */
  mlClient?: MlClient;
}) {
  const { config, logger, repositories } = opts;
  const tokens = createTokenService(config);
  const keyring = createKeyring(config.IDENTITY_SIGNING_KEY, config.IDENTITY_KEY_ID);

  const identity = createIdentityService({
    credentials: repositories.credentials,
    users: repositories.users,
    keyring,
    issuer: config.IDENTITY_ISSUER,
    credentialTtlSeconds: config.IDENTITY_CREDENTIAL_TTL,
    logger,
  });
  const auth = createAuthService({
    users: repositories.users,
    refreshTokens: repositories.refreshTokens,
    tokens,
    hasher: opts.hasher ?? argon2idHasher,
    identity,
    borrowerProfiles: repositories.borrowerProfiles,
    lenderProfiles: repositories.lenderProfiles,
    logger,
  });
  const authenticate = createAuthenticate(tokens, repositories.users);

  const borrowers = createBorrowerService(repositories.borrowerProfiles);
  const loanProducts = createLoanProductService(repositories.loanProducts);
  const loans = createLoanService({
    loans: repositories.loans,
    products: repositories.loanProducts,
    profiles: repositories.borrowerProfiles,
  });
  const borrowerDashboard = createBorrowerDashboardService(loans, repositories.borrowerProfiles);
  const lenders = createLenderService({
    loans,
    users: repositories.users,
    profiles: repositories.borrowerProfiles,
    risk: repositories.riskAssessments,
  });
  const decisions = createDecisionService({
    decisions: repositories.loanDecisions,
    loans,
    maxApprovalAmount: config.LENDER_MAX_APPROVAL_AMOUNT,
    logger,
  });

  const mlClient: MlClient | undefined =
    opts.mlClient ??
    (config.ML_SERVICE_TOKEN
      ? createMlClient({
          baseUrl: config.ML_SERVICE_URL,
          token: config.ML_SERVICE_TOKEN,
          timeoutMs: config.ML_TIMEOUT_MS,
          logger,
        })
      : undefined);
  const risk = createRiskService({
    risk: repositories.riskAssessments,
    loans,
    ml: mlClient,
    recommendation: config,
    logger,
  });
  const loanSubmission = createLoanSubmissionService(loans, risk);

  return {
    config,
    logger,
    repositories,
    tokens,
    identity,
    auth,
    authenticate,
    borrowers,
    borrowerDashboard,
    loanProducts,
    loans,
    lenders,
    risk,
    decisions,
    loanSubmission,
  };
}

export type Container = ReturnType<typeof createContainer>;

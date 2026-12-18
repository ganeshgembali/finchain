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
import { MongoUserRepository } from './modules/users/repository/user.mongo.repository.js';
import type { UserRepository } from './modules/users/types/user.types.js';

export interface Repositories {
  users: UserRepository;
  refreshTokens: RefreshTokenRepository;
  credentials: CredentialRepository;
}

export const createMongoRepositories = (): Repositories => ({
  users: new MongoUserRepository(),
  refreshTokens: new MongoRefreshTokenRepository(),
  credentials: new MongoCredentialRepository(),
});

export function createContainer(opts: {
  config: Config;
  logger: Logger;
  repositories: Repositories;
  hasher?: PasswordHasher;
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
    logger,
  });
  const authenticate = createAuthenticate(tokens, repositories.users);

  return { config, logger, repositories, tokens, identity, auth, authenticate };
}

export type Container = ReturnType<typeof createContainer>;

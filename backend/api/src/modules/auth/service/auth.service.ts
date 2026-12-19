import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import { safeEqualHex } from '../../../shared/crypto.js';
import { AppError, DuplicateKeyError } from '../../../shared/errors.js';
import {
  toProfileDto,
  type BorrowerProfileDto,
  type BorrowerProfileInput,
  type BorrowerProfileRepository,
} from '../../borrowers/types/borrower.types.js';
import type { IdentityService } from '../../identity/service/identity.service.js';
import {
  toLenderProfileDto,
  type LenderProfileDto,
  type LenderProfileRepository,
} from '../../lenders/types/lender.types.js';
import {
  toPublicUser,
  type PublicUser,
  type Role,
  type User,
  type UserConsents,
  type UserRepository,
} from '../../users/types/user.types.js';
import type { AuthSession, RefreshTokenRepository } from '../types/auth.types.js';
import type { PasswordHasher } from './password.service.js';
import type { TokenService } from './token.service.js';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;

const INVALID_CREDENTIALS = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');

export interface AuthServiceDeps {
  users: UserRepository;
  refreshTokens: RefreshTokenRepository;
  tokens: TokenService;
  hasher: PasswordHasher;
  identity: Pick<IdentityService, 'issueCredential'>;
  borrowerProfiles: BorrowerProfileRepository;
  lenderProfiles: LenderProfileRepository;
  logger: Logger;
}

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
  role: Role;
  mobile?: string | undefined;
  dateOfBirth?: string | undefined;
  consents?: { privacyNotice: boolean; identityVerification: boolean } | undefined;
  /** Required for public BORROWER registration (enforced by validation). */
  borrowerProfile?: BorrowerProfileInput | undefined;
  /** Required for public LENDER registration (enforced by validation). */
  lenderProfile?: { institutionName: string } | undefined;
}

export interface RegistrationResult extends AuthSession {
  profile: BorrowerProfileDto | LenderProfileDto | null;
}

export function createAuthService(deps: AuthServiceDeps) {
  const { users, refreshTokens, tokens, hasher, identity, borrowerProfiles, lenderProfiles, logger } = deps;

  // Verified against when the email is unknown so that response time does not reveal it.
  const dummyHash = hasher.hash(randomUUID());

  async function startSession(user: User, familyId: string = randomUUID()): Promise<AuthSession> {
    const access = tokens.signAccessToken(user);
    const refresh = tokens.signRefreshToken({ userId: user.id, familyId });
    await refreshTokens.create({
      jti: refresh.jti,
      userId: user.id,
      familyId,
      tokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
    });
    return {
      user: toPublicUser(user),
      tokens: {
        accessToken: access.token,
        expiresIn: access.expiresIn,
        refreshToken: refresh.token,
        refreshExpiresAt: refresh.expiresAt,
      },
    };
  }

  return {
    /**
     * Creates an account of any role, plus its role profile. Public registration restricts
     * `role` and the payload in the validation layer; the seed script calls this directly.
     * MongoDB transactions need a replica set, so if the profile cannot be saved the user is
     * deleted again (compensating cleanup) and no half-registered account remains.
     */
    async registerUser(input: RegisterInput): Promise<RegistrationResult> {
      const passwordHash = await hasher.hash(input.password);
      const consents: UserConsents | null = input.consents
        ? { ...input.consents, recordedAt: new Date() }
        : null;
      let user: User;
      try {
        user = await users.create({
          email: input.email,
          name: input.name,
          passwordHash,
          role: input.role,
          mobile: input.mobile ?? null,
          dateOfBirth: input.dateOfBirth ?? null,
          consents,
        });
      } catch (err) {
        if (err instanceof DuplicateKeyError) {
          throw err.field === 'mobile'
            ? AppError.conflict('An account with this mobile number already exists', 'MOBILE_TAKEN')
            : AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
        }
        throw err;
      }

      let profile: BorrowerProfileDto | LenderProfileDto | null = null;
      try {
        if (input.borrowerProfile) {
          profile = toProfileDto(await borrowerProfiles.create(user.id, input.borrowerProfile));
        } else if (input.lenderProfile) {
          profile = toLenderProfileDto(await lenderProfiles.create(user.id, input.lenderProfile));
        }
      } catch (err) {
        await users.deleteById(user.id).catch((e) => logger.error({ err: e, userId: user.id }, 'Cleanup after failed registration failed'));
        throw err;
      }

      await identity.issueCredential(user);
      logger.info({ userId: user.id, role: user.role }, 'User registered');
      return { ...(await startSession(user)), profile };
    },

    async login(input: { email: string; password: string }): Promise<AuthSession> {
      const user = await users.findByEmail(input.email);
      if (!user) {
        await hasher.verify(await dummyHash, input.password);
        throw INVALID_CREDENTIALS();
      }
      // Locked accounts get the same generic answer, without evaluating the password.
      if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
        logger.warn({ userId: user.id }, 'Login attempt on locked account');
        throw INVALID_CREDENTIALS();
      }
      const ok = await hasher.verify(user.passwordHash, input.password);
      if (!ok) {
        await users.recordFailedLogin(user.id, MAX_FAILED_LOGINS, LOCK_DURATION_MS);
        throw INVALID_CREDENTIALS();
      }
      if (user.status !== 'ACTIVE') {
        throw new AppError(403, 'ACCOUNT_DISABLED', 'This account is disabled');
      }
      await users.recordSuccessfulLogin(user.id);
      return startSession(user);
    },

    /** Rotates a refresh token. Presenting an already-used token revokes the whole family. */
    async refresh(rawToken: string | undefined): Promise<AuthSession> {
      if (!rawToken) throw AppError.unauthorized('Refresh token missing');
      const claims = tokens.verifyRefreshToken(rawToken);
      const record = await refreshTokens.findByJti(claims.jti);
      if (
        !record ||
        record.userId !== claims.userId ||
        !safeEqualHex(record.tokenHash, tokens.hashToken(rawToken))
      ) {
        throw AppError.unauthorized('Invalid or expired refresh token');
      }
      if (record.revokedAt) {
        await refreshTokens.revokeFamily(record.familyId);
        logger.warn({ userId: record.userId, familyId: record.familyId }, 'Refresh token reuse detected');
        throw AppError.unauthorized('Invalid or expired refresh token');
      }
      const user = await users.findById(record.userId);
      if (!user || user.status !== 'ACTIVE') {
        await refreshTokens.revokeFamily(record.familyId);
        throw AppError.unauthorized('Invalid or expired refresh token');
      }
      const session = await startSession(user, record.familyId);
      const newJti = tokens.verifyRefreshToken(session.tokens.refreshToken).jti;
      const won = await refreshTokens.revokeIfActive(record.jti, newJti);
      if (!won) {
        // A concurrent request already rotated this token: treat as reuse.
        await refreshTokens.revokeFamily(record.familyId);
        throw AppError.unauthorized('Invalid or expired refresh token');
      }
      return session;
    },

    /** Idempotent: unknown, expired or already-revoked tokens are ignored. */
    async logout(rawToken: string | undefined): Promise<void> {
      if (!rawToken) return;
      try {
        const claims = tokens.verifyRefreshToken(rawToken);
        const record = await refreshTokens.findByJti(claims.jti);
        if (record && safeEqualHex(record.tokenHash, tokens.hashToken(rawToken))) {
          await refreshTokens.revokeFamily(record.familyId);
        }
      } catch {
        /* nothing to revoke */
      }
    },

    async getCurrentUser(userId: string): Promise<PublicUser> {
      const user = await users.findById(userId);
      if (!user) throw AppError.unauthorized();
      return toPublicUser(user);
    },

    /** Changes the password and revokes every refresh token and older access token. */
    async changePassword(
      userId: string,
      input: { currentPassword: string; newPassword: string },
    ): Promise<void> {
      const user = await users.findById(userId);
      if (!user) throw AppError.unauthorized();
      if (!(await hasher.verify(user.passwordHash, input.currentPassword))) {
        throw new AppError(403, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect');
      }
      if (input.currentPassword === input.newPassword) {
        throw AppError.badRequest('New password must differ from the current password');
      }
      await users.updatePassword(userId, await hasher.hash(input.newPassword));
      await refreshTokens.revokeAllForUser(userId);
      logger.info({ userId }, 'Password changed');
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;

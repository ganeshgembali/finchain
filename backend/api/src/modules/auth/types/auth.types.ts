import type { PublicUser, Role } from '../../users/types/user.types.js';

export interface AuthContext {
  userId: string;
  role: Role;
}

export interface RefreshTokenRecord {
  /** Unique token id (JWT `jti`). */
  jti: string;
  userId: string;
  /** All tokens descended from one login share a family. */
  familyId: string;
  /** SHA-256 of the full refresh JWT. The raw token is never stored. */
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedBy: string | null;
}

export interface NewRefreshToken {
  jti: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshTokenRepository {
  create(data: NewRefreshToken): Promise<void>;
  findByJti(jti: string): Promise<RefreshTokenRecord | null>;
  /** Atomically revokes an active token. Returns false if it was already revoked. */
  revokeIfActive(jti: string, replacedBy: string | null): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
}

export interface SessionTokens {
  accessToken: string;
  /** Access token lifetime in seconds. */
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface AuthSession {
  user: PublicUser;
  tokens: SessionTokens;
}

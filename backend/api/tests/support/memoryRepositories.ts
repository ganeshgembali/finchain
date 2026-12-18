import { Types } from 'mongoose';
import type { Repositories } from '../../src/container.js';
import type {
  NewRefreshToken,
  RefreshTokenRecord,
  RefreshTokenRepository,
} from '../../src/modules/auth/types/auth.types.js';
import type {
  CredentialRecord,
  CredentialRepository,
  NewCredential,
} from '../../src/modules/identity/types/identity.types.js';
import type { NewUser, User, UserRepository } from '../../src/modules/users/types/user.types.js';
import { DuplicateKeyError } from '../../src/shared/errors.js';

/**
 * In-memory repositories used ONLY by unit/API tests so they run without MongoDB.
 * They mirror the semantics of the Mongo repositories but do not test them.
 */
export class MemoryUserRepository implements UserRepository {
  readonly rows = new Map<string, User>();

  async create(data: NewUser): Promise<User> {
    const email = data.email.toLowerCase();
    if ([...this.rows.values()].some((u) => u.email === email)) throw new DuplicateKeyError('email');
    const now = new Date();
    const user: User = {
      id: new Types.ObjectId().toHexString(),
      ...data,
      email,
      status: 'ACTIVE',
      failedLoginAttempts: 0,
      lockUntil: null,
      passwordChangedAt: now,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(user.id, user);
    return { ...user };
  }
  async findById(id: string) {
    const u = this.rows.get(id);
    return u ? { ...u } : null;
  }
  async findByEmail(email: string) {
    const u = [...this.rows.values()].find((x) => x.email === email.toLowerCase());
    return u ? { ...u } : null;
  }
  async recordFailedLogin(id: string, maxAttempts: number, lockMs: number) {
    const u = this.rows.get(id);
    if (!u) return;
    u.failedLoginAttempts += 1;
    if (u.failedLoginAttempts >= maxAttempts) {
      u.lockUntil = new Date(Date.now() + lockMs);
      u.failedLoginAttempts = 0;
    }
  }
  async recordSuccessfulLogin(id: string) {
    const u = this.rows.get(id);
    if (u) Object.assign(u, { failedLoginAttempts: 0, lockUntil: null, lastLoginAt: new Date() });
  }
  async updatePassword(id: string, passwordHash: string) {
    const u = this.rows.get(id);
    if (u) Object.assign(u, { passwordHash, passwordChangedAt: new Date(), failedLoginAttempts: 0, lockUntil: null });
  }
}

export class MemoryRefreshTokenRepository implements RefreshTokenRepository {
  readonly rows = new Map<string, RefreshTokenRecord>();
  async create(d: NewRefreshToken) {
    this.rows.set(d.jti, { ...d, revokedAt: null, replacedBy: null });
  }
  async findByJti(jti: string) {
    const r = this.rows.get(jti);
    return r ? { ...r } : null;
  }
  async revokeIfActive(jti: string, replacedBy: string | null) {
    const r = this.rows.get(jti);
    if (!r || r.revokedAt) return false;
    r.revokedAt = new Date();
    r.replacedBy = replacedBy;
    return true;
  }
  async revokeFamily(familyId: string) {
    for (const r of this.rows.values()) if (r.familyId === familyId && !r.revokedAt) r.revokedAt = new Date();
  }
  async revokeAllForUser(userId: string) {
    for (const r of this.rows.values()) if (r.userId === userId && !r.revokedAt) r.revokedAt = new Date();
  }
}

export class MemoryCredentialRepository implements CredentialRepository {
  readonly rows = new Map<string, CredentialRecord>();
  async create(d: NewCredential) {
    const rec: CredentialRecord = { ...d, status: 'ACTIVE', revokedAt: null, revocationReason: null };
    this.rows.set(d.credentialId, rec);
    return { ...rec };
  }
  async findByCredentialId(id: string) {
    const r = this.rows.get(id);
    return r ? { ...r } : null;
  }
  async findLatestBySubject(subject: string) {
    const list = [...this.rows.values()]
      .filter((r) => r.subject === subject)
      .sort((a, b) => b.issuedAt.getTime() - a.issuedAt.getTime());
    return list[0] ? { ...list[0] } : null;
  }
  async revoke(id: string, reason: string) {
    const r = this.rows.get(id);
    if (!r) return null;
    Object.assign(r, { status: 'REVOKED', revokedAt: new Date(), revocationReason: reason });
    return { ...r };
  }
}

export function createMemoryRepositories() {
  const repos = {
    users: new MemoryUserRepository(),
    refreshTokens: new MemoryRefreshTokenRepository(),
    credentials: new MemoryCredentialRepository(),
  };
  return repos satisfies Repositories;
}

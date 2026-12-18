import { describe, expect, it } from 'vitest';
import { IdentityCredentialModel } from '../src/modules/identity/model/identityCredential.model.js';
import { RefreshTokenModel } from '../src/modules/auth/model/refreshToken.model.js';
import { UserModel } from '../src/modules/users/model/user.model.js';

// Schema-level checks only: no database connection is involved.
describe('mongoose schemas (validation and indexes, no database)', () => {
  it('User rejects invalid roles/statuses and normalizes email', async () => {
    const bad = new UserModel({ email: 'x@y.test', name: 'N', passwordHash: 'h', role: 'ROOT', status: 'WHATEVER' });
    const err = bad.validateSync();
    expect(err?.errors.role).toBeDefined();
    expect(err?.errors.status).toBeDefined();
    const ok = new UserModel({ email: '  Foo@Bar.TEST ', name: 'N', passwordHash: 'h', role: 'BORROWER' });
    expect(ok.validateSync()).toBeUndefined();
    expect(ok.email).toBe('foo@bar.test');
    expect(ok.status).toBe('ACTIVE');
  });

  it('User declares unique email and role indexes', () => {
    const idx = UserModel.schema.indexes().map(([f, o]) => ({ f, o }));
    expect(idx.some((i) => i.f.email === 1 && i.o?.unique)).toBe(true);
    expect(idx.some((i) => i.f.role === 1)).toBe(true);
  });

  it('RefreshToken has a unique jti and a TTL index on expiresAt', () => {
    const idx = RefreshTokenModel.schema.indexes();
    expect(idx.some(([f, o]) => f.jti === 1 && o?.unique)).toBe(true);
    expect(idx.some(([f, o]) => f.expiresAt === 1 && o?.expireAfterSeconds === 0)).toBe(true);
  });

  it('IdentityCredential requires fields and has a unique credentialId', () => {
    const err = new IdentityCredentialModel({}).validateSync();
    for (const f of ['credentialId', 'subject', 'subjectRole', 'issuer', 'issuedAt', 'expiresAt', 'keyId', 'signature']) {
      expect(err?.errors[f], f).toBeDefined();
    }
    expect(IdentityCredentialModel.schema.indexes().some(([f, o]) => f.credentialId === 1 && o?.unique)).toBe(true);
  });
});

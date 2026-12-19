import { generateKeyPairSync, sign } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { canonicalize } from '../src/shared/canonical.js';
import { createKeyring } from '../src/modules/identity/service/keyring.js';
import { PASSWORD, randomSeed, testApp, uniqueEmail } from './helpers.js';
import { lenderFields, validProfile } from './helpers.js';

type App = ReturnType<typeof testApp>;

async function user(app: App, role: 'BORROWER' | 'LENDER' = 'BORROWER') {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ email: uniqueEmail(), password: PASSWORD, name: 'Demo', role, ...(role === 'LENDER' ? lenderFields : validProfile) });
  return { token: res.body.data.accessToken as string, id: res.body.data.user.id as string };
}

/** Auditors cannot self-register, so create one through the repository + login. */
async function auditor(app: App) {
  const hash = (await import('../src/modules/auth/service/password.service.js')).argon2idHasher;
  const email = uniqueEmail('auditor');
  await app.repositories.users.create({ email, name: 'Auditor', role: 'AUDITOR', passwordHash: await hash.hash(PASSWORD) });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  return { token: res.body.data.accessToken as string };
}

const getCredential = async (app: App, token: string) =>
  (await request(app).get('/api/v1/identity/credential').set('Authorization', `Bearer ${token}`)).body.data;

const verify = (app: App, token: string, body: object) =>
  request(app).post('/api/v1/identity/verify').set('Authorization', `Bearer ${token}`).send(body);

describe('canonical serialization', () => {
  it('is deterministic and key-order independent', () => {
    expect(canonicalize({ b: 1, a: { d: [3, 2], c: 'x' } })).toBe('{"a":{"c":"x","d":[3,2]},"b":1}');
    expect(canonicalize({ a: 1, b: 2 })).toBe(canonicalize({ b: 2, a: 1 }));
  });
  it('rejects values that cannot be serialized deterministically', () => {
    expect(() => canonicalize({ a: undefined })).toThrow();
    expect(() => canonicalize({ a: new Date() })).toThrow();
    expect(() => canonicalize({ a: NaN })).toThrow();
  });
});

describe('keyring (Ed25519)', () => {
  it('signs and verifies, and rejects modified data or unknown key ids', () => {
    const ring = createKeyring(randomSeed(), 'k1');
    const sig = ring.sign(Buffer.from('hello'));
    expect(ring.verify('k1', Buffer.from('hello'), sig)).toBe(true);
    expect(ring.verify('k1', Buffer.from('hellO'), sig)).toBe(false);
    expect(ring.verify('other', Buffer.from('hello'), sig)).toBe(false);
    expect(ring.verify('k1', Buffer.from('hello'), 'not-a-signature')).toBe(false);
  });
  it('is deterministic for a given seed and verifies with retired public keys after rotation', () => {
    const seed = randomSeed();
    const a = createKeyring(seed, 'k1');
    const b = createKeyring(seed, 'k1');
    expect(a.publicKeyFor('k1')).toBe(b.publicKeyFor('k1'));
    const rotated = createKeyring(randomSeed(), 'k2', { k1: a.publicKeyFor('k1')! });
    const oldSig = a.sign(Buffer.from('old'));
    expect(rotated.verify('k1', Buffer.from('old'), oldSig)).toBe(true);
    expect(rotated.currentKeyId).toBe('k2');
  });
  it('rejects a seed of the wrong length', () => {
    expect(() => createKeyring(Buffer.alloc(16).toString('base64'), 'k')).toThrow();
  });
});

describe('GET /identity/credential and /identity/status', () => {
  it('returns the signed credential with the documented fields', async () => {
    const app = testApp();
    const u = await user(app);
    const cred = await getCredential(app, u.token);
    expect(cred).toMatchObject({
      type: 'UdyamflowDemoIdentityCredential',
      version: 1,
      issuer: 'UDYAMFLOW Demo Identity Issuer',
      subject: u.id,
      subjectRole: 'BORROWER',
      keyId: 'udyamflow-identity-key-v1',
      status: 'ACTIVE',
    });
    expect(cred.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(cred.signature).toMatch(/^[A-Za-z0-9_-]{86}$/); // 64-byte Ed25519 signature
    expect(Date.parse(cred.expiresAt)).toBeGreaterThan(Date.parse(cred.issuedAt));
    expect(JSON.stringify(cred)).not.toMatch(/email|password|privateKey/i);
  });

  it('requires authentication and only returns the caller\'s own credential', async () => {
    const app = testApp();
    expect((await request(app).get('/api/v1/identity/credential')).status).toBe(401);
    const a = await user(app);
    const b = await user(app);
    expect((await getCredential(app, a.token)).subject).toBe(a.id);
    expect((await getCredential(app, b.token)).subject).toBe(b.id);
  });

  it('reports a verified ACTIVE status', async () => {
    const app = testApp();
    const u = await user(app);
    const res = await request(app).get('/api/v1/identity/status').set('Authorization', `Bearer ${u.token}`);
    expect(res.body.data).toMatchObject({ hasCredential: true, verified: true, status: 'ACTIVE' });
  });

  it('reports REVOKED state', async () => {
    const app = testApp();
    const u = await user(app);
    const cred = await getCredential(app, u.token);
    const status = async () =>
      (await request(app).get('/api/v1/identity/status').set('Authorization', `Bearer ${u.token}`)).body.data;

    app.repositories.credentials.rows.get(cred.id)!.status = 'REVOKED';
    expect(await status()).toMatchObject({ verified: false, status: 'REVOKED' });
  });
});

describe('POST /identity/verify (auditor-facing)', () => {
  it('is restricted to AUDITOR and ADMIN', async () => {
    const app = testApp();
    const b = await user(app);
    const l = await user(app, 'LENDER');
    const body = { credentialId: '00000000-0000-4000-8000-000000000000' };
    expect((await request(app).post('/api/v1/identity/verify').send(body)).status).toBe(401);
    expect((await verify(app, b.token, body)).status).toBe(403);
    expect((await verify(app, l.token, body)).status).toBe(403);
  });

  it('verifies a stored credential and returns visible proof', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    const res = await verify(app, a.token, { credentialId: cred.id });
    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.checks).toEqual({
      signature: true, keyKnown: true, notExpired: true, notRevoked: true, matchesIssuedRecord: true, subjectRoleCurrent: true,
    });
    expect(res.body.data.proof).toMatchObject({ algorithm: 'Ed25519', keyId: cred.keyId });
    expect(res.body.data.proof.canonicalPayloadSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(res.body.data.proof.publicKey).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/PRIVATE/i);
  });

  it('verifies a presented credential document independently', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    const res = await verify(app, a.token, { credential: cred });
    expect(res.body.data.valid).toBe(true);
  });

  it('detects tampered claims (role escalation, extended expiry)', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);

    const escalated = await verify(app, a.token, { credential: { ...cred, subjectRole: 'LENDER' } });
    expect(escalated.body.data.valid).toBe(false);
    expect(escalated.body.data.checks.signature).toBe(false);

    const extended = await verify(app, a.token, { credential: { ...cred, expiresAt: '2099-01-01T00:00:00.000Z' } });
    expect(extended.body.data.valid).toBe(false);
    expect(extended.body.data.checks.signature).toBe(false);
  });

  it('detects a tampered stored record', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    app.repositories.credentials.rows.get(cred.id)!.subjectRole = 'ADMIN';
    const res = await verify(app, a.token, { credentialId: cred.id });
    expect(res.body.data.valid).toBe(false);
    expect(res.body.data.checks.signature).toBe(false);
  });

  it('rejects a forged credential signed by an attacker key', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    const { signature: _s, status: _st, ...claims } = cred;
    const attacker = generateKeyPairSync('ed25519');
    const forgedSig = sign(null, Buffer.from(canonicalize({ ...claims, subjectRole: 'ADMIN' })), attacker.privateKey).toString('base64url');
    const res = await verify(app, a.token, { credential: { ...claims, subjectRole: 'ADMIN', signature: forgedSig } });
    expect(res.body.data.valid).toBe(false);
    expect(res.body.data.checks.signature).toBe(false);
  });

  it('flags unknown signing keys', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    const res = await verify(app, a.token, { credential: { ...cred, keyId: 'unknown-key' } });
    expect(res.body.data.checks.keyKnown).toBe(false);
    expect(res.body.data.valid).toBe(false);
    expect(res.body.data.proof).toBeNull();
  });

  it('flags revoked credentials', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    // Revocation goes through the service so its behaviour is exercised.
    const { createContainer } = await import('../src/container.js');
    const container = createContainer({ config: app.config, logger: (await import('../src/utils/logger.js')).createLogger(app.config), repositories: app.repositories });
    await container.identity.revokeCredential(cred.id, 'test revocation');
    const res = await verify(app, a.token, { credentialId: cred.id });
    expect(res.body.data.valid).toBe(false);
    expect(res.body.data.checks).toMatchObject({ signature: true, notRevoked: false });
    expect(app.repositories.credentials.rows.get(cred.id)).toMatchObject({ status: 'REVOKED', revocationReason: 'test revocation' });
  });

  it('flags expired credentials', async () => {
    const app = testApp({ env: { IDENTITY_CREDENTIAL_TTL: '1h' } });
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(Date.parse(cred.expiresAt) + 1000);
      const { createContainer } = await import('../src/container.js');
      const container = createContainer({ config: app.config, logger: (await import('../src/utils/logger.js')).createLogger(app.config), repositories: app.repositories });
      const result = await container.identity.verifyById(cred.id);
      expect(result.valid).toBe(false);
      expect(result.checks).toMatchObject({ signature: true, notExpired: false });
    } finally {
      vi.useRealTimers();
    }
    expect(a.token).toBeDefined();
  });

  it('flags credentials whose subject is disabled', async () => {
    const app = testApp();
    const u = await user(app);
    const a = await auditor(app);
    const cred = await getCredential(app, u.token);
    app.repositories.users.rows.get(u.id)!.status = 'DISABLED';
    const res = await verify(app, a.token, { credentialId: cred.id });
    expect(res.body.data.checks.subjectRoleCurrent).toBe(false);
    expect(res.body.data.valid).toBe(false);
  });

  it('validates the request body', async () => {
    const app = testApp();
    const a = await auditor(app);
    expect((await verify(app, a.token, {})).status).toBe(400);
    expect((await verify(app, a.token, { credentialId: 'nope' })).status).toBe(400);
    expect((await verify(app, a.token, { credentialId: '00000000-0000-4000-8000-000000000000' })).status).toBe(404);
    expect((await verify(app, a.token, { credential: { id: 'x' } })).status).toBe(400);
  });
});

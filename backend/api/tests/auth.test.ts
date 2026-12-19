import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { PASSWORD, lenderFields, testApp, uniqueEmail, validProfile } from './helpers.js';

const register = (app: ReturnType<typeof testApp>, body: Record<string, unknown> = {}) =>
  request(app)
    .post('/api/v1/auth/register')
    .send({
      email: uniqueEmail(),
      password: PASSWORD,
      name: 'Demo User',
      role: 'BORROWER',
      ...(body.role === 'LENDER' ? lenderFields : validProfile),
      ...body,
    });

const cookieOf = (res: request.Response) =>
  (res.headers['set-cookie'] as unknown as string[] | undefined)?.find((c) =>
    c.startsWith('udyamflow_refresh='),
  );

describe('POST /auth/register', () => {
  it('creates a user, returns an access token and sets an HttpOnly refresh cookie', async () => {
    const app = testApp();
    const res = await register(app, { email: ' Mixed@Example.TEST ' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({ email: 'mixed@example.test', role: 'BORROWER', status: 'ACTIVE' });
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.refreshToken).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|argon2/);
    const cookie = cookieOf(res)!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookie).not.toMatch(/Secure/i); // test env is not production
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('stores an argon2id hash, never the plaintext password', async () => {
    const app = testApp();
    await register(app, { email: 'hash@example.test' });
    const stored = [...app.repositories.users.rows.values()][0]!;
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
    expect(stored.passwordHash).not.toContain(PASSWORD);
  });

  it('issues a signed identity credential at registration', async () => {
    const app = testApp();
    const res = await register(app);
    const cred = await request(app)
      .get('/api/v1/identity/credential')
      .set('Authorization', `Bearer ${res.body.data.accessToken}`);
    expect(cred.status).toBe(200);
    expect(cred.body.data).toMatchObject({ subject: res.body.data.user.id, subjectRole: 'BORROWER', status: 'ACTIVE' });
  });

  it('rejects ADMIN and AUDITOR self-registration', async () => {
    const app = testApp();
    for (const role of ['ADMIN', 'AUDITOR', 'admin']) {
      const res = await register(app, { role });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect(app.repositories.users.rows.size).toBe(0);
  });

  it('rejects mass-assignment of unknown fields', async () => {
    const res = await register(testApp(), { status: 'DISABLED', isAdmin: true });
    expect(res.status).toBe(400);
  });

  it('rejects weak passwords and invalid emails', async () => {
    const app = testApp();
    expect((await register(app, { password: 'short1' })).status).toBe(400);
    expect((await register(app, { password: 'onlyletterslong' })).status).toBe(400);
    expect((await register(app, { password: '1234567890123' })).status).toBe(400);
    expect((await register(app, { email: 'nope' })).status).toBe(400);
  });

  it('prevents duplicate registration (case-insensitive)', async () => {
    const app = testApp();
    expect((await register(app, { email: 'dup@example.test' })).status).toBe(201);
    const res = await register(app, { email: 'DUP@example.test' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('survives NoSQL-operator injection attempts in the body', async () => {
    const app = testApp();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  it('logs in with valid credentials', async () => {
    const app = testApp();
    await register(app, { email: 'login@example.test' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'LOGIN@example.test', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(cookieOf(res)).toBeDefined();
  });

  it('returns the same generic error for unknown email and wrong password', async () => {
    const app = testApp();
    await register(app, { email: 'known@example.test' });
    const wrong = await request(app).post('/api/v1/auth/login').send({ email: 'known@example.test', password: 'wrong-password-1' });
    const unknown = await request(app).post('/api/v1/auth/login').send({ email: 'nobody@example.test', password: 'wrong-password-1' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toEqual(unknown.body.error);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('locks the account after repeated failures, even for the right password', async () => {
    const app = testApp();
    await register(app, { email: 'lock@example.test' });
    for (let i = 0; i < 5; i++) {
      await request(app).post('/api/v1/auth/login').send({ email: 'lock@example.test', password: 'wrong-password-1' });
    }
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'lock@example.test', password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('allows login again after the lock expires', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const app = testApp();
      await register(app, { email: 'unlock@example.test' });
      for (let i = 0; i < 5; i++) {
        await request(app).post('/api/v1/auth/login').send({ email: 'unlock@example.test', password: 'wrong-password-1' });
      }
      vi.setSystemTime(Date.now() + 16 * 60 * 1000);
      const res = await request(app).post('/api/v1/auth/login').send({ email: 'unlock@example.test', password: PASSWORD });
      expect(res.status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects disabled accounts', async () => {
    const app = testApp();
    const reg = await register(app, { email: 'disabled@example.test' });
    app.repositories.users.rows.get(reg.body.data.user.id)!.status = 'DISABLED';
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'disabled@example.test', password: PASSWORD });
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe('ACCOUNT_DISABLED');
    // An already-issued access token stops working too.
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${reg.body.data.accessToken}`);
    expect(me.status).toBe(403);
  });

  it('rate limits credential endpoints', async () => {
    const app = testApp({ env: { AUTH_RATE_LIMIT_MAX: '3' } });
    const codes: number[] = [];
    for (let i = 0; i < 5; i++) {
      codes.push((await request(app).post('/api/v1/auth/login').send({ email: 'x@example.test', password: 'wrong-password-1' })).status);
    }
    expect(codes.slice(0, 3)).toEqual([401, 401, 401]);
    expect(codes.slice(3)).toEqual([429, 429]);
  });
});

describe('GET /auth/me and access tokens', () => {
  it('requires a valid bearer token', async () => {
    const app = testApp();
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    expect((await request(app).get('/api/v1/auth/me').set('Authorization', 'Basic abc')).status).toBe(401);
  });

  it('returns the current user', async () => {
    const app = testApp();
    const reg = await register(app, { email: 'me@example.test' });
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${reg.body.data.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('me@example.test');
  });

  it('rejects expired access tokens', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const app = testApp({ env: { ACCESS_TOKEN_TTL: '1m' } });
      const reg = await register(app);
      vi.setSystemTime(Date.now() + 2 * 60 * 1000);
      const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${reg.body.data.accessToken}`);
      expect(res.status).toBe(401);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not accept a refresh token as an access token', async () => {
    const app = testApp();
    const agent = request.agent(app);
    const reg = await agent.post('/api/v1/auth/register').send({ email: uniqueEmail(), password: PASSWORD, name: 'A', role: 'BORROWER', ...validProfile });
    const refreshJwt = /udyamflow_refresh=([^;]+)/.exec(cookieOf(reg)!)![1]!;
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${refreshJwt}`);
    expect(res.status).toBe(401);
  });

  it('ignores a forged role claim: authorization uses the database role', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    const app = testApp();
    const reg = await register(app);
    const forged = jwt.sign({ typ: 'access', role: 'ADMIN' }, 'wrong-secret-wrong-secret-wrong-secret', {
      subject: reg.body.data.user.id, issuer: 'udyamflow-api', audience: 'udyamflow-clients',
    });
    expect((await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
    // A genuine token with an inflated role claim is also not trusted.
    const inflated = jwt.sign({ typ: 'access', role: 'ADMIN' }, app.config.JWT_ACCESS_SECRET, {
      subject: reg.body.data.user.id, issuer: 'udyamflow-api', audience: 'udyamflow-clients', expiresIn: 60,
    });
    const verify = await request(app).post('/api/v1/identity/verify').set('Authorization', `Bearer ${inflated}`).send({ credentialId: '00000000-0000-4000-8000-000000000000' });
    expect(verify.status).toBe(403);
  });

  it('rejects alg=none tokens', async () => {
    const app = testApp();
    const reg = await register(app);
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: reg.body.data.user.id, typ: 'access', iss: 'udyamflow-api', aud: 'udyamflow-clients', exp: 9999999999 })}.`;
    expect((await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${none}`)).status).toBe(401);
  });
});

describe('refresh token rotation and logout', () => {
  const setup = async () => {
    const app = testApp();
    const agent = request.agent(app);
    const reg = await agent.post('/api/v1/auth/register').send({ email: uniqueEmail(), password: PASSWORD, name: 'A', role: 'BORROWER', ...validProfile });
    return { app, agent, reg, cookie: cookieOf(reg)!.split(';')[0]! };
  };

  it('rotates the refresh token and returns a new access token', async () => {
    const { app, agent, cookie } = await setup();
    const res = await agent.post('/api/v1/auth/refresh');
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    const newCookie = cookieOf(res)!.split(';')[0]!;
    expect(newCookie).not.toBe(cookie);
    expect([...app.repositories.refreshTokens.rows.values()].filter((r) => !r.revokedAt)).toHaveLength(1);
  });

  it('stores only a hash of the refresh token', async () => {
    const { app, cookie } = await setup();
    const raw = cookie.split('=')[1]!;
    const rows = [...app.repositories.refreshTokens.rows.values()];
    expect(rows[0]!.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(rows)).not.toContain(raw);
  });

  it('detects reuse of a rotated token and revokes the whole family', async () => {
    const { app, cookie } = await setup();
    const first = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(first.status).toBe(200);
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(replay.status).toBe(401);
    const newCookie = cookieOf(first)!.split(';')[0]!;
    const afterReuse = await request(app).post('/api/v1/auth/refresh').set('Cookie', newCookie);
    expect(afterReuse.status).toBe(401);
  });

  it('rejects missing, malformed and tampered refresh tokens', async () => {
    const { app, cookie } = await setup();
    expect((await request(app).post('/api/v1/auth/refresh')).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/refresh').set('Cookie', 'udyamflow_refresh=abc')).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/refresh').set('Cookie', `${cookie}x`)).status).toBe(401);
  });

  it('rejects refresh from an untrusted Origin', async () => {
    const { app, cookie } = await setup();
    const res = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).set('Origin', 'http://evil.example');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('UNTRUSTED_ORIGIN');
    const ok = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).set('Origin', 'http://localhost:3000');
    expect(ok.status).toBe(200);
  });

  it('logout revokes the session and clears the cookie; it is idempotent', async () => {
    const { app, cookie } = await setup();
    const out = await request(app).post('/api/v1/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(200);
    expect(cookieOf(out)).toMatch(/udyamflow_refresh=;/);
    expect((await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie)).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/logout').set('Cookie', cookie)).status).toBe(200);
    expect((await request(app).post('/api/v1/auth/logout')).status).toBe(200);
  });

  it('sets Secure cookies in production', async () => {
    const app = testApp({ env: { NODE_ENV: 'production' } });
    const res = await register(app);
    expect(cookieOf(res)).toMatch(/Secure/i);
  });
});

describe('POST /auth/change-password', () => {
  it('changes the password, revokes sessions and old access tokens', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const app = testApp();
      const reg = await register(app, { email: 'chg@example.test' });
      const cookie = cookieOf(reg)!.split(';')[0]!;
      const token = reg.body.data.accessToken;
      vi.setSystemTime(Date.now() + 5000);

      const wrong = await request(app).post('/api/v1/auth/change-password').set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: 'not-the-password1', newPassword: 'Another-Pass-99' });
      expect(wrong.status).toBe(403);
      const same = await request(app).post('/api/v1/auth/change-password').set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: PASSWORD, newPassword: PASSWORD });
      expect(same.status).toBe(400);

      const ok = await request(app).post('/api/v1/auth/change-password').set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: PASSWORD, newPassword: 'Another-Pass-99' });
      expect(ok.status).toBe(200);

      expect((await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(401);
      expect((await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie)).status).toBe(401);
      expect((await request(app).post('/api/v1/auth/login').send({ email: 'chg@example.test', password: PASSWORD })).status).toBe(401);
      expect((await request(app).post('/api/v1/auth/login').send({ email: 'chg@example.test', password: 'Another-Pass-99' })).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it('requires authentication and a strong new password', async () => {
    const app = testApp();
    expect((await request(app).post('/api/v1/auth/change-password').send({})).status).toBe(401);
    const reg = await register(app);
    const weak = await request(app).post('/api/v1/auth/change-password').set('Authorization', `Bearer ${reg.body.data.accessToken}`)
      .send({ currentPassword: PASSWORD, newPassword: 'weak' });
    expect(weak.status).toBe(400);
  });
});

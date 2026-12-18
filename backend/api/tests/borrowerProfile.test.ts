import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createUser, testApp, validProfile } from './helpers.js';

const put = (app: ReturnType<typeof testApp>, token: string, body: object) =>
  request(app).put('/api/v1/borrower/profile').set('Authorization', `Bearer ${token}`).send(body);

describe('borrower profile', () => {
  it('requires authentication and the BORROWER role', async () => {
    const app = testApp();
    expect((await request(app).get('/api/v1/borrower/profile')).status).toBe(401);
    expect((await request(app).put('/api/v1/borrower/profile').send(validProfile)).status).toBe(401);
    for (const role of ['LENDER', 'ADMIN', 'AUDITOR'] as const) {
      const u = await createUser(app, role);
      expect((await request(app).get('/api/v1/borrower/profile').set(u.auth)).status).toBe(403);
      expect((await put(app, u.token, validProfile)).status).toBe(403);
    }
  });

  it('returns 404 PROFILE_NOT_FOUND before a profile exists', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const res = await request(app).get('/api/v1/borrower/profile').set(b.auth);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('PROFILE_NOT_FOUND');
  });

  it('creates (201), then updates (200) and retrieves the profile', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const created = await put(app, b.token, validProfile);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ ...validProfile, userId: b.id });
    expect(created.body.data.id).toMatch(/^[a-f0-9]{24}$/);

    const updated = await put(app, b.token, { ...validProfile, monthlyIncome: 60000, repaymentHistoryScore: 90 });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ monthlyIncome: 60000, repaymentHistoryScore: 90 });
    expect(updated.body.data.id).toBe(created.body.data.id);

    const got = await request(app).get('/api/v1/borrower/profile').set(b.auth);
    expect(got.body.data.monthlyIncome).toBe(60000);
  });

  it('isolates profiles per user and ignores a client-supplied userId', async () => {
    const app = testApp();
    const a = await createUser(app, 'BORROWER');
    const b = await createUser(app, 'BORROWER');
    await put(app, a.token, validProfile);
    await put(app, b.token, { ...validProfile, monthlyIncome: 99000 });
    expect((await request(app).get('/api/v1/borrower/profile').set(a.auth)).body.data.monthlyIncome).toBe(45000);
    expect((await request(app).get('/api/v1/borrower/profile').set(b.auth)).body.data.monthlyIncome).toBe(99000);

    const spoof = await put(app, a.token, { ...validProfile, userId: b.id });
    expect(spoof.status).toBe(400);
    expect(app.repositories.borrowerProfiles.rows.get(b.id)!.monthlyIncome).toBe(99000);
  });

  it.each([
    ['decimal income', { monthlyIncome: 100.5 }],
    ['zero income', { monthlyIncome: 0 }],
    ['negative income', { monthlyIncome: -5 }],
    ['negative obligations', { existingMonthlyObligations: -1 }],
    ['string income', { monthlyIncome: '45000' }],
    ['huge income', { monthlyIncome: 1e12 }],
    ['score above 100', { repaymentHistoryScore: 101 }],
    ['score below 0', { incomeStability: -1 }],
    ['NaN-like variability', { cashFlowVariability: null }],
    ['unknown employment type', { employmentOrBusinessType: 'PILOT' }],
    ['extra field', { aadhaar: '1234' }],
  ])('rejects invalid input: %s', async (_name, patch) => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const res = await put(app, b.token, { ...validProfile, ...patch });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(app.repositories.borrowerProfiles.rows.size).toBe(0);
  });

  it('requires every field (PUT replaces the profile)', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const { monthlyIncome: _m, ...partial } = validProfile;
    expect((await put(app, b.token, partial)).status).toBe(400);
  });
});

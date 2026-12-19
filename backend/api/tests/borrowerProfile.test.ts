import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createUser, testApp, validProfile } from './helpers.js';

type App = ReturnType<typeof testApp>;
const put = (app: App, token: string, body: object) =>
  request(app).put('/api/v1/borrower/profile').set('Authorization', `Bearer ${token}`).send(body);
const get = (app: App, token: string) =>
  request(app).get('/api/v1/borrower/profile').set('Authorization', `Bearer ${token}`);

describe('borrower profile', () => {
  it('requires authentication and the BORROWER role', async () => {
    const app = testApp();
    expect((await request(app).get('/api/v1/borrower/profile')).status).toBe(401);
    expect((await request(app).put('/api/v1/borrower/profile').send(validProfile)).status).toBe(401);
    for (const role of ['LENDER', 'ADMIN', 'AUDITOR'] as const) {
      const u = await createUser(app, role);
      expect((await get(app, u.token)).status).toBe(403);
      expect((await put(app, u.token, { city: 'X-city' })).status).toBe(403);
    }
  });

  it('returns the profile saved at registration, with PAN masked', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER', { pan: 'abcde1234f', gstin: '22ABCDE1234F1Z5' });
    const res = await get(app, b.token);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ ...validProfile, userId: b.id, panMasked: 'XXXXXX234F', gstinMasked: '22XXXXXXX34F1Z5', estimatedMonthlyCashFlow: 45000 });
    expect(res.body.data.gstin).toBeUndefined();
    expect(res.body.data.pan).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('ABCDE1234F');
    expect(app.repositories.borrowerProfiles.rows.get(b.id)!.pan).toBe('ABCDE1234F'); // stored normalised
  });

  it('returns 404 PROFILE_NOT_FOUND when a borrower has no profile', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    app.repositories.borrowerProfiles.rows.delete(b.id);
    const res = await get(app, b.token);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('PROFILE_NOT_FOUND');
  });

  it('updates permitted fields (partial) and keeps the rest', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const res = await put(app, b.token, { monthlyRevenue: 200000, city: 'Guntur' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ monthlyRevenue: 200000, city: 'Guntur', businessName: validProfile.businessName });
    expect((await get(app, b.token)).body.data.estimatedMonthlyCashFlow).toBe(95000);
  });

  it('creates a missing profile (201) only with the core fields', async () => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    app.repositories.borrowerProfiles.rows.delete(b.id);
    const partial = await put(app, b.token, { city: 'Guntur' });
    expect(partial.status).toBe(422);
    expect(partial.body.error.code).toBe('PROFILE_INCOMPLETE');
    const created = await put(app, b.token, validProfile);
    expect(created.status).toBe(201);
  });

  it('isolates profiles per user and rejects a client-supplied userId', async () => {
    const app = testApp();
    const a = await createUser(app, 'BORROWER');
    const b = await createUser(app, 'BORROWER', { monthlyRevenue: 99000 });
    expect((await get(app, a.token)).body.data.monthlyRevenue).toBe(150000);
    expect((await get(app, b.token)).body.data.monthlyRevenue).toBe(99000);
    const spoof = await put(app, a.token, { monthlyRevenue: 1, userId: b.id });
    expect(spoof.status).toBe(400);
    expect(app.repositories.borrowerProfiles.rows.get(b.id)!.monthlyRevenue).toBe(99000);
  });

  it.each([
    ['repaymentHistoryScore', { repaymentHistoryScore: 99 }],
    ['incomeStability', { incomeStability: 99 }],
    ['cashFlowVariability', { cashFlowVariability: 1 }],
    ['riskScore', { riskScore: 0.01 }],
    ['recommendedAmount', { recommendedAmount: 1e6 }],
    ['role', { role: 'ADMIN' }],
    ['status', { status: 'ACTIVE' }],
    ['emailVerified', { emailVerified: true }],
  ])('rejects protected field: %s', async (_n, body) => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const res = await put(app, b.token, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it.each([
    ['decimal revenue', { monthlyRevenue: 100.5 }],
    ['negative revenue', { monthlyRevenue: -5 }],
    ['negative EMI', { existingMonthlyEmi: -1 }],
    ['string revenue', { monthlyRevenue: '45000' }],
    ['huge revenue', { monthlyRevenue: 1e12 }],
    ['null revenue', { monthlyRevenue: null }],
    ['unknown business type', { businessType: 'PILOT' }],
    ['bad PAN', { pan: '1234' }],
    ['bad PIN code', { postalCode: '12' }],
    ['empty body', {}],
  ])('rejects invalid input: %s', async (_name, body) => {
    const app = testApp();
    const b = await createUser(app, 'BORROWER');
    const res = await put(app, b.token, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(app.repositories.borrowerProfiles.rows.get(b.id)!.monthlyRevenue).toBe(150000);
  });
});

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '../src/scripts/seed.js';
import { createUser, testApp, validProduct } from './helpers.js';

type App = ReturnType<typeof testApp>;
const post = (app: App, token: string, body: object) =>
  request(app).post('/api/v1/loan-products').set('Authorization', `Bearer ${token}`).send(body);

describe('loan products', () => {
  it('lets ADMIN create a product and normalizes the identifier', async () => {
    const app = testApp();
    const admin = await createUser(app, 'ADMIN');
    const res = await post(app, admin.token, { ...validProduct, productId: ' test-loan ' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ ...validProduct, status: 'ACTIVE', productId: 'TEST-LOAN' });
  });

  it('denies creation and updates to non-admins', async () => {
    const app = testApp();
    const admin = await createUser(app, 'ADMIN');
    await post(app, admin.token, validProduct);
    for (const role of ['BORROWER', 'LENDER', 'AUDITOR'] as const) {
      const u = await createUser(app, role);
      expect((await post(app, u.token, { ...validProduct, productId: 'OTHER-1' })).status).toBe(403);
      const patch = await request(app).patch('/api/v1/loan-products/TEST-LOAN').set(u.auth).send({ name: 'Hacked name' });
      expect(patch.status).toBe(403);
    }
    expect((await request(app).post('/api/v1/loan-products').send(validProduct)).status).toBe(401);
  });

  it('rejects a duplicate productId with 409 PRODUCT_EXISTS', async () => {
    const app = testApp();
    const admin = await createUser(app, 'ADMIN');
    expect((await post(app, admin.token, validProduct)).status).toBe(201);
    const dup = await post(app, admin.token, { ...validProduct, productId: 'test-loan' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('PRODUCT_EXISTS');
  });

  it.each([
    ['min amount above max', { minimumAmount: 300000 }],
    ['min tenure above max', { minimumTenureMonths: 48 }],
    ['zero amount', { minimumAmount: 0 }],
    ['decimal amount', { maximumAmount: 1000.5 }],
    ['negative amount', { minimumAmount: -10 }],
    ['tenure above 120', { maximumTenureMonths: 121 }],
    ['zero tenure', { minimumTenureMonths: 0 }],
    ['negative interest', { interestRate: -1 }],
    ['interest above 36', { interestRate: 36.01 }],
    ['interest with 3 decimals', { interestRate: 9.123 }],
    ['bad productId', { productId: 'a b' }],
    ['unknown field', { createdBy: 'me' }],
    ['bad status', { status: 'DELETED' }],
  ])('rejects invalid product: %s', async (_n, patch) => {
    const app = testApp();
    const admin = await createUser(app, 'ADMIN');
    const res = await post(app, admin.token, { ...validProduct, ...patch });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('shows borrowers only ACTIVE products, admins everything', async () => {
    const app = testApp();
    const admin = await createUser(app, 'ADMIN');
    const borrower = await createUser(app, 'BORROWER');
    await post(app, admin.token, validProduct);
    await post(app, admin.token, { ...validProduct, productId: 'OLD-LOAN', status: 'INACTIVE' });

    const b = await request(app).get('/api/v1/loan-products').set(borrower.auth);
    expect(b.body.data.map((p: { productId: string }) => p.productId)).toEqual(['TEST-LOAN']);
    expect(b.body.meta).toMatchObject({ page: 1, limit: 20, total: 1, totalPages: 1 });
    // Borrowers cannot widen the filter.
    const sneaky = await request(app).get('/api/v1/loan-products?status=INACTIVE').set(borrower.auth);
    expect(sneaky.body.data.map((p: { productId: string }) => p.productId)).toEqual(['TEST-LOAN']);

    const a = await request(app).get('/api/v1/loan-products').set(admin.auth);
    expect(a.body.data).toHaveLength(2);
    const inactive = await request(app).get('/api/v1/loan-products?status=INACTIVE').set(admin.auth);
    expect(inactive.body.data.map((p: { productId: string }) => p.productId)).toEqual(['OLD-LOAN']);

    expect((await request(app).get('/api/v1/loan-products/TEST-LOAN').set(borrower.auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/loan-products/OLD-LOAN').set(borrower.auth)).status).toBe(404);
    expect((await request(app).get('/api/v1/loan-products/OLD-LOAN').set(admin.auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/loan-products/NOPE-1').set(admin.auth)).status).toBe(404);
    expect((await request(app).get('/api/v1/loan-products')).status).toBe(401);
  });

  it('paginates', async () => {
    const app = testApp();
    const admin = await createUser(app, 'ADMIN');
    for (const p of DEMO_PRODUCTS) await post(app, admin.token, p);
    const page1 = await request(app).get('/api/v1/loan-products?limit=3').set(admin.auth);
    const page2 = await request(app).get('/api/v1/loan-products?limit=3&page=2').set(admin.auth);
    expect(page1.body.data).toHaveLength(3);
    expect(page2.body.data).toHaveLength(1);
    expect(page1.body.meta).toEqual({ page: 1, limit: 3, total: 4, totalPages: 2 });
    expect((await request(app).get('/api/v1/loan-products?limit=1000').set(admin.auth)).status).toBe(400);
    expect((await request(app).get('/api/v1/loan-products?page=0').set(admin.auth)).status).toBe(400);
  });

  it('seeds four valid demo products', () => {
    expect(DEMO_PRODUCTS.map((p) => p.productId)).toEqual(['EDU-LOAN', 'SMALL-BIZ', 'MICRO-ENT', 'EMERGENCY']);
  });

  describe('PATCH', () => {
    const setup = async () => {
      const app = testApp();
      const admin = await createUser(app, 'ADMIN');
      await post(app, admin.token, validProduct);
      const patch = (body: object, id = 'TEST-LOAN') =>
        request(app).patch(`/api/v1/loan-products/${id}`).set(admin.auth).send(body);
      return { app, admin, patch };
    };

    it('updates permitted fields', async () => {
      const { patch } = await setup();
      const res = await patch({ interestRate: 10.25, status: 'INACTIVE', maximumAmount: 300000 });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ interestRate: 10.25, status: 'INACTIVE', maximumAmount: 300000 });
    });

    it('validates the merged result against existing limits', async () => {
      const { patch } = await setup();
      const res = await patch({ maximumAmount: 5000 }); // below existing minimum of 10000
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].path).toBe('minimumAmount');
      expect((await patch({ minimumTenureMonths: 40 })).status).toBe(400);
    });

    it('rejects empty bodies, unknown fields and productId changes', async () => {
      const { patch } = await setup();
      expect((await patch({})).status).toBe(400);
      expect((await patch({ productId: 'NEW-ID' })).status).toBe(400);
      expect((await patch({ role: 'ADMIN' })).status).toBe(400);
    });

    it('returns 404 for unknown products', async () => {
      const { patch } = await setup();
      expect((await patch({ name: 'Another name' }, 'NOPE-1')).status).toBe(404);
    });
  });
});

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/errors.js';
import { createLoanService } from '../src/modules/loans/service/loan.service.js';
import { generateLoanNumber } from '../src/modules/loans/service/loanNumber.js';
import { createUser, testApp, validProduct, validProfile, type TestApp, type TestUser } from './helpers.js';

const loanBody = { productId: 'TEST-LOAN', requestedAmount: 100000, purpose: 'Buy a sewing machine', tenureMonths: 12 };

async function world() {
  const app = testApp();
  const admin = await createUser(app, 'ADMIN');
  const borrower = await createUser(app, 'BORROWER');
  const lender = await createUser(app, 'LENDER');
  const auditor = await createUser(app, 'AUDITOR');
  await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
  return { app, admin, borrower, lender, auditor };
}

const submit = (app: TestApp, u: TestUser, body: object = loanBody) =>
  request(app).post('/api/v1/loans').set(u.auth).send(body);

describe('loan number', () => {
  it('has a readable format with a random component', () => {
    const n = generateLoanNumber(new Date('2025-03-09T10:00:00Z'));
    expect(n).toMatch(/^UF-20250309-[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(new Set(Array.from({ length: 500 }, () => generateLoanNumber())).size).toBe(500);
  });
});

describe('POST /loans', () => {
  it('submits an application owned by the caller with status SUBMITTED', async () => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      borrowerId: borrower.id,
      status: 'SUBMITTED',
      requestedAmount: 100000,
      purpose: 'Buy a sewing machine',
      tenureMonths: 12,
      product: { productId: 'TEST-LOAN', name: 'Test Loan' },
      riskAssessmentId: null,
      assignedLenderId: null,
      decisionId: null,
      version: 0,
    });
    expect(res.body.data.loanNumber).toMatch(/^UF-\d{8}-[0-9A-Z]{8}$/);
    expect(res.body.data.applicationDate).toMatch(/Z$/);
  });

  it('snapshots financials from the profile, not from the request', async () => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower);
    expect(res.body.data).toMatchObject({
      // ML inputs: estimated cash flow (revenue - expenses) and EMI from the profile.
      monthlyIncome: 45000,
      existingMonthlyObligations: 5000,
      // Never client-provided; no backend repayment records exist yet.
      repaymentHistoryScore: null,
      incomeStability: null,
      cashFlowVariability: null,
      financialSnapshot: { monthlyRevenue: 150000, monthlyBusinessExpenses: 105000, existingMonthlyEmi: 5000, estimatedMonthlyCashFlow: 45000 },
    });
    // A later profile edit does not rewrite the stored application.
    await request(app).put('/api/v1/borrower/profile').set(borrower.auth).send({ monthlyRevenue: 1000 });
    const again = await request(app).get(`/api/v1/loans/${res.body.data.id}`).set(borrower.auth);
    expect(again.body.data.monthlyIncome).toBe(45000);
    expect(again.body.data.financialSnapshot.monthlyRevenue).toBe(150000);
  });

  it('is BORROWER only', async () => {
    const { app, lender, admin, auditor } = await world();
    expect((await request(app).post('/api/v1/loans').send(loanBody)).status).toBe(401);
    for (const u of [lender, admin, auditor]) expect((await submit(app, u)).status).toBe(403);
  });

  it.each([
    ['borrowerId', { borrowerId: '665f1c2e8b3a4d0012a1b2c3' }],
    ['status', { status: 'APPROVED' }],
    ['riskScore', { riskScore: 5 }],
    ['riskCategory', { riskCategory: 'LOW' }],
    ['approvalStatus', { approvalStatus: 'APPROVED' }],
    ['decision', { decision: 'APPROVE' }],
    ['transactionHash', { transactionHash: '0xabc' }],
    ['monthlyIncome', { monthlyIncome: 9999999 }],
    ['loanNumber', { loanNumber: 'UF-20250101-AAAAAAAA' }],
  ])('rejects client-supplied %s', async (_n, extra) => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, ...extra });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(app.repositories.loans.rows.size).toBe(0);
  });

  it.each([
    ['decimal amount', { requestedAmount: 1000.5 }],
    ['negative amount', { requestedAmount: -5 }],
    ['zero amount', { requestedAmount: 0 }],
    ['string amount', { requestedAmount: '100000' }],
    ['decimal tenure', { tenureMonths: 6.5 }],
    ['zero tenure', { tenureMonths: 0 }],
    ['short purpose', { purpose: 'a' }],
    ['long purpose', { purpose: 'x'.repeat(501) }],
    ['missing product', { productId: undefined }],
    ['bad product format', { productId: '$ne' }],
  ])('rejects invalid input: %s', async (_n, patch) => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, ...patch });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces product amount and tenure limits (422 with limits)', async () => {
    const { app, borrower } = await world();
    const low = await submit(app, borrower, { ...loanBody, requestedAmount: 9999 });
    expect(low.status).toBe(422);
    expect(low.body.error.code).toBe('PRODUCT_RULES_VIOLATED');
    expect(low.body.error.details[0]).toMatchObject({ field: 'requestedAmount', min: 10000, max: 200000 });
    expect((await submit(app, borrower, { ...loanBody, requestedAmount: 200001 })).status).toBe(422);
    expect((await submit(app, borrower, { ...loanBody, requestedAmount: 10000 })).status).toBe(201);
    expect((await submit(app, borrower, { ...loanBody, requestedAmount: 200000 })).status).toBe(201);
    const tenure = await submit(app, borrower, { ...loanBody, tenureMonths: 37, requestedAmount: 5 });
    expect(tenure.status).toBe(422);
    expect(tenure.body.error.details.map((d: { field: string }) => d.field).sort()).toEqual(['requestedAmount', 'tenureMonths']);
    expect((await submit(app, borrower, { ...loanBody, tenureMonths: 5 })).status).toBe(422);
    expect((await submit(app, borrower, { ...loanBody, tenureMonths: 36 })).status).toBe(201);
  });

  it('rejects unknown and inactive products', async () => {
    const { app, borrower, admin } = await world();
    expect((await submit(app, borrower, { ...loanBody, productId: 'NOPE-1' })).status).toBe(404);
    await request(app).patch('/api/v1/loan-products/TEST-LOAN').set(admin.auth).send({ status: 'INACTIVE' });
    const res = await submit(app, borrower);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PRODUCT_INACTIVE');
  });

  it('requires a borrower profile', async () => {
    const { app } = await world();
    const fresh = await createUser(app, 'BORROWER');
    app.repositories.borrowerProfiles.rows.delete(fresh.id); // e.g. an account seeded without one
    const res = await submit(app, fresh);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PROFILE_REQUIRED');
  });

  it('retries on a loan number collision and gives up eventually', async () => {
    const { app, borrower } = await world();
    const first = await submit(app, borrower);
    const seq = [first.body.data.loanNumber, first.body.data.loanNumber, 'UF-20250101-ABCDEFGH'];
    const svc = createLoanService({
      loans: app.repositories.loans, products: app.repositories.loanProducts, profiles: app.repositories.borrowerProfiles,
      generateLoanNumber: () => seq.shift() ?? first.body.data.loanNumber,
    });
    const ok = await svc.submit(borrower.id, loanBody as never);
    expect(ok.loanNumber).toBe('UF-20250101-ABCDEFGH');
    const stuck = createLoanService({
      loans: app.repositories.loans, products: app.repositories.loanProducts, profiles: app.repositories.borrowerProfiles,
      generateLoanNumber: () => first.body.data.loanNumber,
    });
    await expect(stuck.submit(borrower.id, loanBody as never)).rejects.toThrow('Duplicate');
  });
});

describe('access control for GET /loans and GET /loans/:id', () => {
  it('borrowers only see their own applications', async () => {
    const { app, borrower } = await world();
    const other = await createUser(app, 'BORROWER');
    await request(app).put('/api/v1/borrower/profile').set(other.auth).send(validProfile);
    const mine = await submit(app, borrower);
    const theirs = await submit(app, other);

    const list = await request(app).get('/api/v1/loans').set(borrower.auth);
    expect(list.body.data.map((l: { id: string }) => l.id)).toEqual([mine.body.data.id]);

    expect((await request(app).get(`/api/v1/loans/${mine.body.data.id}`).set(borrower.auth)).status).toBe(200);
    const cross = await request(app).get(`/api/v1/loans/${theirs.body.data.id}`).set(borrower.auth);
    expect(cross.status).toBe(404);
    expect(cross.body.error.code).toBe('NOT_FOUND');
  });

  it('lenders, admins and auditors can read; unauthenticated cannot', async () => {
    const { app, borrower, lender, admin, auditor } = await world();
    const loan = await submit(app, borrower);
    const id = loan.body.data.id;
    for (const u of [lender, admin, auditor]) {
      expect((await request(app).get(`/api/v1/loans/${id}`).set(u.auth)).status).toBe(200);
      expect((await request(app).get('/api/v1/loans').set(u.auth)).body.data).toHaveLength(1);
    }
    expect((await request(app).get(`/api/v1/loans/${id}`)).status).toBe(401);
    expect((await request(app).get('/api/v1/loans')).status).toBe(401);
  });

  it('hides loans from lenders when they are assigned to another lender or not open', async () => {
    const { app, borrower, lender } = await world();
    const other = await createUser(app, 'LENDER');
    const loan = await submit(app, borrower);
    const row = app.repositories.loans.rows.get(loan.body.data.id)!;

    row.assignedLenderId = other.id;
    expect((await request(app).get(`/api/v1/loans/${row.id}`).set(lender.auth)).status).toBe(404);
    expect((await request(app).get(`/api/v1/loans/${row.id}`).set(other.auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/lender/applications').set(lender.auth)).body.data).toHaveLength(0);

    row.assignedLenderId = null;
    row.status = 'ACTIVE';
    expect((await request(app).get(`/api/v1/loans/${row.id}`).set(lender.auth)).status).toBe(404);
    row.status = 'ASSESSED';
    expect((await request(app).get(`/api/v1/loans/${row.id}`).set(lender.auth)).status).toBe(200);
  });

  it('rejects malformed loan ids and returns 404 for unknown ones', async () => {
    const { app, borrower } = await world();
    for (const bad of ['abc', '123', 'zzzzzzzzzzzzzzzzzzzzzzzz', '%7B%24ne%7D']) {
      const res = await request(app).get(`/api/v1/loans/${bad}`).set(borrower.auth);
      expect(res.status, bad).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect((await request(app).get('/api/v1/loans/665f1c2e8b3a4d0012a1b2c3').set(borrower.auth)).status).toBe(404);
  });
});

describe('listing: pagination, filtering and sorting', () => {
  async function seeded() {
    const w = await world();
    await request(w.app).post('/api/v1/loan-products').set(w.admin.auth).send({ ...validProduct, productId: 'SECOND-1', name: 'Second' });
    const amounts = [20000, 50000, 30000, 80000, 10000];
    const ids: string[] = [];
    for (const [i, a] of amounts.entries()) {
      const r = await submit(w.app, w.borrower, { ...loanBody, requestedAmount: a, productId: i % 2 ? 'SECOND-1' : 'TEST-LOAN' });
      ids.push(r.body.data.id);
    }
    return { ...w, ids, amounts };
  }
  const get = (app: TestApp, u: TestUser, qs: string) => request(app).get(`/api/v1/loans?${qs}`).set(u.auth);

  it('paginates with metadata', async () => {
    const { app, borrower } = await seeded();
    const p1 = await get(app, borrower, 'limit=2&page=1');
    const p3 = await get(app, borrower, 'limit=2&page=3');
    expect(p1.body.data).toHaveLength(2);
    expect(p3.body.data).toHaveLength(1);
    expect(p1.body.meta).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 });
    expect((await get(app, borrower, 'limit=2&page=4')).body.data).toHaveLength(0);
    expect((await get(app, borrower, 'limit=101')).status).toBe(400);
    expect((await get(app, borrower, 'page=-1')).status).toBe(400);
    expect((await get(app, borrower, 'limit=abc')).status).toBe(400);
  });

  it('sorts using an allowlist (default: newest first)', async () => {
    const { app, borrower, ids } = await seeded();
    expect((await get(app, borrower, '')).body.data.map((l: { id: string }) => l.id)).toEqual([...ids].reverse());
    expect((await get(app, borrower, 'sortBy=requestedAmount&order=asc')).body.data.map((l: { requestedAmount: number }) => l.requestedAmount))
      .toEqual([10000, 20000, 30000, 50000, 80000]);
    expect((await get(app, borrower, 'sortBy=requestedAmount&order=desc')).body.data[0].requestedAmount).toBe(80000);
    expect((await get(app, borrower, 'sortBy=passwordHash')).status).toBe(400);
    expect((await get(app, borrower, 'sortBy[$gt]=1')).status).toBe(400);
    expect((await get(app, borrower, 'order=sideways')).status).toBe(400);
  });

  it('filters by status, product and date range', async () => {
    const { app, borrower, ids } = await seeded();
    app.repositories.loans.rows.get(ids[0]!)!.status = 'APPROVED';
    expect((await get(app, borrower, 'status=APPROVED')).body.data).toHaveLength(1);
    expect((await get(app, borrower, 'status=SUBMITTED')).body.meta.total).toBe(4);
    expect((await get(app, borrower, 'status=BOGUS')).status).toBe(400);

    expect((await get(app, borrower, 'productId=SECOND-1')).body.meta.total).toBe(2);
    expect((await get(app, borrower, 'productId=test-loan')).body.meta.total).toBe(3);
    expect((await get(app, borrower, 'productId=NOPE-1')).body.meta.total).toBe(0);

    const t = (id: string) => app.repositories.loans.rows.get(id)!.applicationDate.toISOString();
    const from = encodeURIComponent(t(ids[1]!));
    const to = encodeURIComponent(t(ids[3]!));
    expect((await get(app, borrower, `from=${from}&to=${to}`)).body.meta.total).toBe(3);
    expect((await get(app, borrower, `from=${from}`)).body.meta.total).toBe(4);
    expect((await get(app, borrower, `from=${to}&to=${from}`)).status).toBe(400);
    expect((await get(app, borrower, 'from=yesterday')).status).toBe(400);
  });

  it('rejects unknown query parameters and operator-style input', async () => {
    const { app, borrower } = await seeded();
    expect((await get(app, borrower, 'borrowerId=665f1c2e8b3a4d0012a1b2c3')).status).toBe(400);
    expect((await get(app, borrower, 'status[$ne]=SUBMITTED')).status).toBe(400);
    expect((await get(app, borrower, 'filter={"a":1}')).status).toBe(400);
  });

  it('applies the same scope to lender applications', async () => {
    const { app, lender, borrower } = await seeded();
    const res = await request(app).get('/api/v1/lender/applications?limit=2').set(lender.auth);
    expect(res.body.meta.total).toBe(5);
    expect(res.body.data).toHaveLength(2);
    expect((await request(app).get('/api/v1/lender/applications').set(borrower.auth)).status).toBe(403);
  });
});

describe('dashboards', () => {
  it('computes the borrower dashboard from stored data', async () => {
    const { app, borrower } = await world();
    const empty = await request(app).get('/api/v1/borrower/dashboard').set(borrower.auth);
    expect(empty.body.data).toMatchObject({ totalApplications: 0, pendingApplications: 0, totalRequestedAmount: 0, recentApplications: [], profileComplete: true });

    const a = await submit(app, borrower, { ...loanBody, requestedAmount: 20000 });
    const b = await submit(app, borrower, { ...loanBody, requestedAmount: 30000 });
    const c = await submit(app, borrower, { ...loanBody, requestedAmount: 40000 });
    const d = await submit(app, borrower, { ...loanBody, requestedAmount: 50000 });
    const rows = app.repositories.loans.rows;
    rows.get(a.body.data.id)!.status = 'APPROVED';
    rows.get(b.body.data.id)!.status = 'REJECTED';
    rows.get(c.body.data.id)!.status = 'ACTIVE';
    void d;

    const res = await request(app).get('/api/v1/borrower/dashboard').set(borrower.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalApplications: 4,
      pendingApplications: 1,
      approvedApplications: 1,
      rejectedApplications: 1,
      activeLoans: 1,
      totalRequestedAmount: 140000,
      applicationsByStatus: { SUBMITTED: 1, APPROVED: 1, REJECTED: 1, ACTIVE: 1 },
    });
    expect(res.body.data.recentApplications).toHaveLength(4);
    expect(res.body.data.recentApplications[0].requestedAmount).toBe(50000);
  });

  it('only counts the caller\'s loans and requires the BORROWER role', async () => {
    const { app, borrower, lender } = await world();
    await submit(app, borrower);
    const other = await createUser(app, 'BORROWER');
    app.repositories.borrowerProfiles.rows.delete(other.id);
    const res = await request(app).get('/api/v1/borrower/dashboard').set(other.auth);
    expect(res.body.data).toMatchObject({ totalApplications: 0, profileComplete: false });
    expect((await request(app).get('/api/v1/borrower/dashboard').set(lender.auth)).status).toBe(403);
    expect((await request(app).get('/api/v1/borrower/dashboard')).status).toBe(401);
  });

  it('computes the lender dashboard', async () => {
    const { app, borrower, lender, auditor } = await world();
    const amounts = [20000, 40000, 60000];
    const ids: string[] = [];
    for (const a of amounts) ids.push((await submit(app, borrower, { ...loanBody, requestedAmount: a })).body.data.id);
    app.repositories.loans.rows.get(ids[2]!)!.status = 'ACTIVE'; // not open, so invisible to lenders
    const res = await request(app).get('/api/v1/lender/dashboard').set(lender.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      pendingApplications: 2,
      totalApplications: 2,
      applicationsByStatus: { SUBMITTED: 2 },
      requestedAmount: { total: 60000, pending: 60000, averagePerApplication: 30000 },
    });
    expect(res.body.data.recentSubmissions).toHaveLength(2);
    expect((await request(app).get('/api/v1/lender/dashboard').set(auditor.auth)).status).toBe(403);
  });
});

describe('status changes (internal service)', () => {
  async function loanService() {
    const { app, borrower } = await world();
    const created = await submit(app, borrower);
    const svc = createLoanService({
      loans: app.repositories.loans, products: app.repositories.loanProducts, profiles: app.repositories.borrowerProfiles,
    });
    return { app, svc, id: created.body.data.id as string };
  }

  it('applies valid transitions and records extras', async () => {
    const { svc, id, app } = await loanService();
    const assessed = await svc.changeStatus(id, 'ASSESSED', { extras: { riskAssessmentId: '665f1c2e8b3a4d0012a1b2c3' } });
    expect(assessed).toMatchObject({ status: 'ASSESSED', version: 1, riskAssessmentId: '665f1c2e8b3a4d0012a1b2c3' });
    await svc.changeStatus(id, 'PENDING_LENDER_DECISION');
    expect(app.repositories.loans.rows.get(id)!.version).toBe(2);
  });

  it('rejects invalid transitions without modifying the loan', async () => {
    const { svc, id, app } = await loanService();
    await expect(svc.changeStatus(id, 'APPROVED')).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION', statusCode: 409 });
    await expect(svc.changeStatus(id, 'ACTIVE')).rejects.toBeInstanceOf(AppError);
    expect(app.repositories.loans.rows.get(id)).toMatchObject({ status: 'SUBMITTED', version: 0 });
    await expect(svc.changeStatus('665f1c2e8b3a4d0012a1b2c3', 'ASSESSED')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('detects a stale version (optimistic concurrency)', async () => {
    const { svc, id } = await loanService();
    await svc.changeStatus(id, 'ASSESSED', { expectedVersion: 0 });
    await expect(svc.changeStatus(id, 'PENDING_LENDER_DECISION', { expectedVersion: 0 })).rejects.toMatchObject({
      code: 'CONCURRENT_MODIFICATION',
      statusCode: 409,
    });
    await expect(svc.changeStatus(id, 'PENDING_LENDER_DECISION', { expectedVersion: 1 })).resolves.toMatchObject({ version: 2 });
  });

  it('has no HTTP route that changes status', async () => {
    const { app, id } = await loanService();
    const admin = await createUser(app, 'ADMIN');
    for (const method of ['patch', 'put', 'delete'] as const) {
      const res = await request(app)[method](`/api/v1/loans/${id}`).set(admin.auth).send({ status: 'APPROVED' });
      expect(res.status).toBe(404);
    }
    expect(app.repositories.loans.rows.get(id)!.status).toBe('SUBMITTED');
  });
});

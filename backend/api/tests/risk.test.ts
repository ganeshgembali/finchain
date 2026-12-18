import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/errors.js';
import { createUser, testApp, validProduct, validProfile, type TestApp, type TestUser } from './helpers.js';
import { fakeMlClient, mlPrediction } from './fakeMl.js';

const loanBody = { productId: 'TEST-LOAN', requestedAmount: 100000, purpose: 'Buy a sewing machine', tenureMonths: 12 };

async function world(opts: Parameters<typeof testApp>[0] = {}) {
  const ml = fakeMlClient();
  const app = testApp({ mlClient: ml, ...opts });
  const admin = await createUser(app, 'ADMIN');
  const borrower = await createUser(app, 'BORROWER');
  const lender = await createUser(app, 'LENDER');
  const auditor = await createUser(app, 'AUDITOR');
  await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
  await request(app).put('/api/v1/borrower/profile').set(borrower.auth).send(validProfile);
  const loan = await request(app).post('/api/v1/loans').set(borrower.auth).send(loanBody);
  return { app, ml, admin, borrower, lender, auditor, loanId: loan.body.data.id as string };
}
const assess = (app: TestApp, u: TestUser, id: string) => request(app).post(`/api/v1/loans/${id}/assess`).set(u.auth);
const risk = (app: TestApp, u: TestUser, id: string) => request(app).get(`/api/v1/loans/${id}/risk`).set(u.auth);

describe('POST /loans/:loanId/assess', () => {
  it('calls the ML service with the stored loan inputs, saves the result and moves the loan to PENDING_LENDER_DECISION', async () => {
    const { app, ml, lender, loanId } = await world();
    const res = await assess(app, lender, loanId);
    expect(res.status).toBe(200);
    expect(ml.calls).toHaveLength(1);
    expect(ml.calls[0]!.features).toEqual({
      monthlyIncome: 45000, existingMonthlyObligations: 5000, requestedAmount: 100000, tenureMonths: 12,
      repaymentHistoryScore: 82, incomeStability: 75, cashFlowVariability: 30,
    });
    expect(ml.calls[0]!.requestId).toBe(res.headers['x-request-id']);
    expect(res.body.data).toMatchObject({
      loanId, assessedBy: lender.id, riskCategory: 'MEDIUM', modelVersion: 'test-model-1',
      loanStatus: 'PENDING_LENDER_DECISION',
    });
    expect(res.body.data.explanation.topFactors[0].direction).toBe('INCREASES_RISK');
    expect(res.body.data.disclaimer).toBeTruthy();

    const stored = app.repositories.loans.rows.get(loanId)!;
    expect(stored.status).toBe('PENDING_LENDER_DECISION');
    expect(stored.riskAssessmentId).toBe(res.body.data.id);
    expect(stored.version).toBe(2);
    expect(app.repositories.riskAssessments.rows.size).toBe(1);
  });

  it('never approves or rejects: the loan is left for the lender', async () => {
    const { app, lender, loanId } = await world({ mlClient: fakeMlClient((f) => mlPrediction(f, { riskCategory: 'LOW', defaultProbability: 0.01 })) });
    await assess(app, lender, loanId);
    const status = app.repositories.loans.rows.get(loanId)!.status;
    expect(['APPROVED', 'REJECTED', 'ACTIVE']).not.toContain(status);
    expect(app.repositories.loans.rows.get(loanId)!.decisionId).toBeNull();
  });

  it('allows ADMIN, and denies BORROWER, AUDITOR and anonymous callers', async () => {
    const { app, admin, borrower, auditor, ml, loanId } = await world();
    expect((await request(app).post(`/api/v1/loans/${loanId}/assess`)).status).toBe(401);
    for (const u of [borrower, auditor]) expect((await assess(app, u, loanId)).status).toBe(403);
    expect(ml.calls).toHaveLength(0);
    expect((await assess(app, admin, loanId)).status).toBe(200);
  });

  it('returns 404 for unknown loans, 400 for malformed ids, and 404 for loans a lender cannot see', async () => {
    const { app, lender, loanId } = await world();
    expect((await assess(app, lender, '665f1c2e8b3a4d0012a1b2c3')).status).toBe(404);
    expect((await assess(app, lender, 'abc')).status).toBe(400);
    const other = await createUser(app, 'LENDER');
    app.repositories.loans.rows.get(loanId)!.assignedLenderId = other.id;
    expect((await assess(app, lender, loanId)).status).toBe(404);
  });

  it('rejects a second assessment (state machine) without calling ML again', async () => {
    const { app, ml, lender, loanId } = await world();
    expect((await assess(app, lender, loanId)).status).toBe(200);
    const again = await assess(app, lender, loanId);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('INVALID_STATE_TRANSITION');
    expect(ml.calls).toHaveLength(1);
    expect(app.repositories.riskAssessments.rows.size).toBe(1);
  });

  it('returns 503 ML_NOT_CONFIGURED when no token is configured, and leaves the loan SUBMITTED', async () => {
    const app = testApp(); // no mlClient and no ML_SERVICE_TOKEN
    const admin = await createUser(app, 'ADMIN');
    const borrower = await createUser(app, 'BORROWER');
    const lender = await createUser(app, 'LENDER');
    await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
    await request(app).put('/api/v1/borrower/profile').set(borrower.auth).send(validProfile);
    const loan = await request(app).post('/api/v1/loans').set(borrower.auth).send(loanBody);
    const res = await assess(app, lender, loan.body.data.id);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('ML_NOT_CONFIGURED');
    expect(app.repositories.loans.rows.get(loan.body.data.id)!.status).toBe('SUBMITTED');
  });

  it('keeps the loan SUBMITTED and stores nothing when the ML service fails', async () => {
    const failing = fakeMlClient(() => { throw new AppError(503, 'ML_UNAVAILABLE', 'The risk assessment service is currently unavailable'); });
    const { app, lender, loanId } = await world({ mlClient: failing });
    const res = await assess(app, lender, loanId);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('ML_UNAVAILABLE');
    expect(app.repositories.loans.rows.get(loanId)).toMatchObject({ status: 'SUBMITTED', version: 0, riskAssessmentId: null });
    expect(app.repositories.riskAssessments.rows.size).toBe(0);
    // A later retry works once the service is back (new world with a working client is not needed here).
  });

  it('lets exactly one of two concurrent assessments win and removes the loser\'s record', async () => {
    const { app, lender, admin, loanId } = await world();
    const [a, b] = await Promise.all([assess(app, lender, loanId), assess(app, admin, loanId)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(app.repositories.riskAssessments.rows.size).toBe(1);
    const stored = app.repositories.loans.rows.get(loanId)!;
    expect(stored.riskAssessmentId).toBe([...app.repositories.riskAssessments.rows.keys()][0]);
    expect(stored.status).toBe('PENDING_LENDER_DECISION');
  });

  it('assesses different risk levels using the ML result, not a local rule', async () => {
    const high = fakeMlClient((f) => mlPrediction(f, { riskCategory: 'HIGH', defaultProbability: 0.77 }));
    const { app, lender, loanId } = await world({ mlClient: high });
    const res = await assess(app, lender, loanId);
    expect(res.body.data).toMatchObject({ riskCategory: 'HIGH', defaultProbability: 0.77 });
  });
});

describe('GET /loans/:loanId/risk', () => {
  it('returns the stored assessment to the borrower, lenders, admins and auditors', async () => {
    const { app, borrower, lender, admin, auditor, loanId } = await world();
    await assess(app, lender, loanId);
    for (const u of [borrower, lender, admin, auditor]) {
      const res = await risk(app, u, loanId);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ loanId, riskCategory: 'MEDIUM', modelVersion: 'test-model-1' });
      expect(res.body.data.explanation.summary).toBe('Test summary.');
    }
  });

  it('returns 404 RISK_NOT_FOUND before assessment, and 404 for other borrowers\' loans', async () => {
    const { app, borrower, lender, loanId } = await world();
    const notYet = await risk(app, borrower, loanId);
    expect(notYet.status).toBe(404);
    expect(notYet.body.error.code).toBe('RISK_NOT_FOUND');
    await assess(app, lender, loanId);
    const stranger = await createUser(app, 'BORROWER');
    expect((await risk(app, stranger, loanId)).status).toBe(404);
    expect((await request(app).get(`/api/v1/loans/${loanId}/risk`)).status).toBe(401);
    expect((await risk(app, borrower, 'abc')).status).toBe(400);
  });

  it('does not disturb existing loan routes', async () => {
    const { app, borrower, loanId } = await world();
    expect((await request(app).get(`/api/v1/loans/${loanId}`).set(borrower.auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/loans').set(borrower.auth)).body.meta.total).toBe(1);
    expect((await request(app).get(`/api/v1/loans/${loanId}/unknown`).set(borrower.auth)).status).toBe(404);
  });
});

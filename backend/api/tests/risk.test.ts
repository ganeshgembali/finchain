import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/errors.js';
import type { MlFeatures } from '../src/integrations/ml/ml.types.js';
import { createUser, testApp, validProduct, type TestApp, type TestUser } from './helpers.js';
import { fakeMlClient, mlPrediction } from './fakeMl.js';

const loanBody = { productId: 'TEST-LOAN', requestedAmount: 100000, purpose: 'Buy a sewing machine', tenureMonths: 12 };
const unavailable = () => new AppError(503, 'ML_UNAVAILABLE', 'The risk assessment service is currently unavailable');

/** A fake ML client that can be switched off and on during a test. */
function switchableMl() {
  const state = { down: false };
  const ml = fakeMlClient((f: MlFeatures) => {
    if (state.down) throw unavailable();
    return mlPrediction(f);
  });
  return { ml, state };
}

async function world(opts: { ml?: ReturnType<typeof fakeMlClient>; borrowerOverrides?: Record<string, unknown>; noMl?: boolean } = {}) {
  const ml = opts.ml ?? fakeMlClient();
  const app = testApp(opts.noMl ? {} : { mlClient: ml });
  const admin = await createUser(app, 'ADMIN');
  const borrower = await createUser(app, 'BORROWER', opts.borrowerOverrides ?? {});
  const lender = await createUser(app, 'LENDER');
  const auditor = await createUser(app, 'AUDITOR');
  await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
  return { app, ml, admin, borrower, lender, auditor };
}
const submit = (app: TestApp, u: TestUser, body: object = loanBody) => request(app).post('/api/v1/loans').set(u.auth).send(body);
const assess = (app: TestApp, u: TestUser, id: string) => request(app).post(`/api/v1/loans/${id}/assess`).set(u.auth);
const risk = (app: TestApp, u: TestUser, id: string) => request(app).get(`/api/v1/loans/${id}/risk`).set(u.auth);

describe('automatic assessment on POST /loans', () => {
  it('saves the loan, calls the ML service with mapped features and moves it to PENDING_LENDER_DECISION', async () => {
    const { app, ml, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, cibilScore: 735 });
    expect(res.status).toBe(201);
    expect(ml.calls).toHaveLength(1);
    // Exact model feature set, from the persisted profile snapshot; CIBIL is not a feature.
    expect(ml.calls[0]!.features).toEqual({
      monthlyIncome: 45000, // 150000 revenue - 105000 expenses (estimate)
      existingMonthlyObligations: 5000, // existingMonthlyEmi
      requestedAmount: 100000,
      tenureMonths: 12,
      repaymentHistoryScore: null, // no backend repayment records
      incomeStability: null,
      cashFlowVariability: null,
    });
    expect(Object.keys(ml.calls[0]!.features)).not.toContain('cibilScore');
    expect(ml.calls[0]!.requestId).toBe(res.headers['x-request-id']);
    expect(res.body.data).toMatchObject({
      status: 'PENDING_LENDER_DECISION',
      assessmentStatus: 'COMPLETED',
      cibil: { score: 735, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' },
      risk: { riskCategory: 'MEDIUM', modelVersion: 'test-model-1', imputedFeatures: ['repaymentHistoryScore', 'incomeStability', 'cashFlowVariability'] },
    });
    expect(res.body.data.risk.recommendation).toMatchObject({ policy: 'HACKATHON_DEMO_POLICY', policyVersion: '1' });
    expect(res.body.data.decision).toBeNull();
  });

  it('persists model output, explanation, imputation, data-quality notes, CIBIL snapshot and recommendation', async () => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, cibilScore: 720 });
    const record = [...app.repositories.riskAssessments.rows.values()][0]!;
    const expected = mlPrediction({ monthlyIncome: 45000, existingMonthlyObligations: 5000, requestedAmount: 100000, tenureMonths: 12, repaymentHistoryScore: null, incomeStability: null, cashFlowVariability: null });
    expect(record).toMatchObject({
      loanId: res.body.data.id,
      assessedBy: borrower.id,
      trigger: 'AUTOMATIC',
      defaultProbability: expected.assessment.defaultProbability,
      riskCategory: expected.assessment.riskCategory,
      explanation: expected.explanation,
      imputedFeatures: expected.imputedFeatures,
      cibil: { score: 720, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' },
    });
    expect(record.featureSources.monthlyIncome).toMatch(/^ESTIMATED/);
    expect(record.featureSources.repaymentHistoryScore).toMatch(/^NOT_AVAILABLE/);
    expect(record.dataQualityWarnings.join(' ')).toMatch(/not verified income/);
    expect(record.dataQualityWarnings.join(' ')).toMatch(/No backend repayment records/);
    expect(app.repositories.loans.rows.get(res.body.data.id)).toMatchObject({ riskAssessmentId: record.id, assessmentStatus: 'COMPLETED' });
  });

  it('keeps the application when the ML service is down (FAILED, still SUBMITTED), and a lender can retry', async () => {
    const { ml, state } = switchableMl();
    const { app, borrower, lender } = await world({ ml });
    state.down = true;
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'SUBMITTED', assessmentStatus: 'FAILED', riskAssessmentId: null, risk: null });
    expect(res.body.data.assessmentMessage).toMatch(/ML_UNAVAILABLE/);
    expect(app.repositories.loans.rows.size).toBe(1);
    expect(app.repositories.riskAssessments.rows.size).toBe(0);

    // Retry while still down: 503, nothing changes.
    expect((await assess(app, lender, res.body.data.id)).status).toBe(503);
    expect(app.repositories.loans.rows.get(res.body.data.id)!.status).toBe('SUBMITTED');

    state.down = false;
    const retry = await assess(app, lender, res.body.data.id);
    expect(retry.status).toBe(200);
    expect(retry.body.data).toMatchObject({ loanStatus: 'PENDING_LENDER_DECISION', assessmentStatus: 'COMPLETED', trigger: 'MANUAL', assessedBy: lender.id });
  });

  it('records FAILED (ML_NOT_CONFIGURED) when no ML token is configured', async () => {
    const { app, borrower } = await world({ noMl: true });
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'SUBMITTED', assessmentStatus: 'FAILED' });
    expect(res.body.data.assessmentMessage).toMatch(/ML_NOT_CONFIGURED/);
  });

  it('routes to manual review (NEEDS_REVIEW) when cash flow is outside the model range, without calling ML', async () => {
    const { app, ml, borrower } = await world({ borrowerOverrides: { monthlyRevenue: 50000, monthlyBusinessExpenses: 49500 } });
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    expect(ml.calls).toHaveLength(0);
    expect(res.body.data).toMatchObject({ status: 'PENDING_LENDER_DECISION', assessmentStatus: 'NEEDS_REVIEW', riskAssessmentId: null, risk: null });
    expect(res.body.data.assessmentMessage).toMatch(/CASH_FLOW_OUT_OF_MODEL_RANGE/);
  });

  it('routes to manual review when there is no cash flow at all (monthlyIncome stored as null)', async () => {
    const { app, borrower } = await world({ borrowerOverrides: { monthlyRevenue: 80000, monthlyBusinessExpenses: 90000 } });
    const res = await submit(app, borrower);
    expect(res.body.data).toMatchObject({ monthlyIncome: null, assessmentStatus: 'NEEDS_REVIEW', status: 'PENDING_LENDER_DECISION' });
    expect(res.body.data.financialSnapshot.estimatedMonthlyCashFlow).toBe(-10000);
  });

  it('routes to manual review when the ML service rejects the inputs', async () => {
    const rejecting = fakeMlClient(() => { throw new AppError(422, 'ML_INPUT_REJECTED', 'The risk assessment service rejected the loan inputs'); });
    const { app, borrower } = await world({ ml: rejecting });
    const res = await submit(app, borrower);
    expect(res.body.data).toMatchObject({ assessmentStatus: 'NEEDS_REVIEW', status: 'PENDING_LENDER_DECISION' });
  });

  it('uses the ML result for the category, never a local rule', async () => {
    const high = fakeMlClient((f) => mlPrediction(f, { riskCategory: 'HIGH', defaultProbability: 0.77 }));
    const { app, borrower } = await world({ ml: high });
    const res = await submit(app, borrower);
    expect(res.body.data.risk).toMatchObject({ riskCategory: 'HIGH', defaultProbability: 0.77 });
    expect(res.body.data.risk.recommendation).toMatchObject({ amount: null, manualReviewRequired: true });
  });

  it('never approves or rejects automatically', async () => {
    const low = fakeMlClient((f) => mlPrediction(f, { riskCategory: 'LOW', defaultProbability: 0.01 }));
    const { app, borrower } = await world({ ml: low });
    const res = await submit(app, borrower);
    expect(['APPROVED', 'REJECTED', 'ACTIVE']).not.toContain(res.body.data.status);
    expect(res.body.data).toMatchObject({ decision: null, approvedAmount: null, decisionId: null });
  });
});

describe('POST /loans/:loanId/assess (manual retry)', () => {
  async function failedLoan() {
    const { ml, state } = switchableMl();
    const w = await world({ ml });
    state.down = true;
    const res = await submit(w.app, w.borrower);
    state.down = false;
    return { ...w, ml, loanId: res.body.data.id as string };
  }

  it('allows LENDER and ADMIN; denies BORROWER, AUDITOR and anonymous callers', async () => {
    const { app, admin, borrower, auditor, ml, loanId } = await failedLoan();
    const callsBefore = ml.calls.length;
    expect((await request(app).post(`/api/v1/loans/${loanId}/assess`)).status).toBe(401);
    for (const u of [borrower, auditor]) expect((await assess(app, u, loanId)).status).toBe(403);
    expect(ml.calls.length).toBe(callsBefore);
    expect((await assess(app, admin, loanId)).status).toBe(200);
  });

  it('returns 404 for unknown loans, 400 for malformed ids, and 404 for loans a lender cannot see', async () => {
    const { app, lender, loanId } = await failedLoan();
    expect((await assess(app, lender, '665f1c2e8b3a4d0012a1b2c3')).status).toBe(404);
    expect((await assess(app, lender, 'abc')).status).toBe(400);
    const other = await createUser(app, 'LENDER');
    app.repositories.loans.rows.get(loanId)!.assignedLenderId = other.id;
    expect((await assess(app, lender, loanId)).status).toBe(404);
  });

  it('rejects assessing an already assessed loan (state machine) without calling ML', async () => {
    const { app, ml, borrower, lender } = await world();
    const res = await submit(app, borrower);
    const again = await assess(app, lender, res.body.data.id);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('INVALID_STATE_TRANSITION');
    expect(ml.calls).toHaveLength(1);
    expect(app.repositories.riskAssessments.rows.size).toBe(1);
  });

  it('lets exactly one of two concurrent assessments win and removes the loser\'s record', async () => {
    const { app, lender, admin, loanId } = await failedLoan();
    const [a, b] = await Promise.all([assess(app, lender, loanId), assess(app, admin, loanId)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(app.repositories.riskAssessments.rows.size).toBe(1);
    const stored = app.repositories.loans.rows.get(loanId)!;
    expect(stored.riskAssessmentId).toBe([...app.repositories.riskAssessments.rows.keys()][0]);
    expect(stored).toMatchObject({ status: 'PENDING_LENDER_DECISION', assessmentStatus: 'COMPLETED' });
  });
});

describe('GET /loans/:loanId/risk', () => {
  it('returns the stored assessment to the borrower, lenders, admins and auditors', async () => {
    const { app, borrower, lender, admin, auditor } = await world();
    const res = await submit(app, borrower, { ...loanBody, cibilScore: 700 });
    const loanId = res.body.data.id;
    for (const u of [borrower, lender, admin, auditor]) {
      const r = await risk(app, u, loanId);
      expect(r.status).toBe(200);
      expect(r.body.data).toMatchObject({ loanId, riskCategory: 'MEDIUM', modelVersion: 'test-model-1', cibil: { score: 700 } });
      expect(r.body.data.explanation.summary).toBe('Test summary.');
    }
  });

  it('returns 404 RISK_NOT_FOUND with the assessment status when none exists, and 404 for others\' loans', async () => {
    const { ml, state } = switchableMl();
    const { app, borrower } = await world({ ml });
    state.down = true;
    const res = await submit(app, borrower);
    const notYet = await risk(app, borrower, res.body.data.id);
    expect(notYet.status).toBe(404);
    expect(notYet.body.error).toMatchObject({ code: 'RISK_NOT_FOUND', details: { assessmentStatus: 'FAILED' } });
    const stranger = await createUser(app, 'BORROWER');
    expect((await risk(app, stranger, res.body.data.id)).status).toBe(404);
    expect((await request(app).get(`/api/v1/loans/${res.body.data.id}/risk`)).status).toBe(401);
    expect((await risk(app, borrower, 'abc')).status).toBe(400);
  });

  it('does not disturb existing loan routes', async () => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower);
    const loanId = res.body.data.id;
    expect((await request(app).get(`/api/v1/loans/${loanId}`).set(borrower.auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/loans').set(borrower.auth)).body.meta.total).toBe(1);
    expect((await request(app).get(`/api/v1/loans/${loanId}/unknown`).set(borrower.auth)).status).toBe(404);
  });
});

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/errors.js';
import { createUser, testApp, validProduct, type TestApp, type TestUser } from './helpers.js';
import { fakeMlClient, mlPrediction } from './fakeMl.js';

const loanBody = { productId: 'TEST-LOAN', requestedAmount: 100000, purpose: 'Working capital', tenureMonths: 12 };

async function world(opts: { env?: NodeJS.ProcessEnv; ml?: ReturnType<typeof fakeMlClient> } = {}) {
  const app = testApp({ mlClient: opts.ml ?? fakeMlClient(), ...(opts.env ? { env: opts.env } : {}) });
  const admin = await createUser(app, 'ADMIN');
  const borrower = await createUser(app, 'BORROWER', { pan: 'ABCDE1234F', mobile: '9876543210' });
  const lender = await createUser(app, 'LENDER');
  const auditor = await createUser(app, 'AUDITOR');
  await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
  return { app, admin, borrower, lender, auditor };
}
const submit = (app: TestApp, u: TestUser, body: object = loanBody) => request(app).post('/api/v1/loans').set(u.auth).send(body);
const decide = (app: TestApp, u: TestUser, id: string, body: object) =>
  request(app).patch(`/api/v1/lender/applications/${id}/decision`).set(u.auth).send(body);

describe('CIBIL on loan applications', () => {
  it('stores a supplied score as borrower-provided and unverified', async () => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, cibilScore: 735 });
    expect(res.status).toBe(201);
    expect(res.body.data.cibil).toEqual({ score: 735, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' });
  });

  it.each([[undefined], [null]])('stores missing (%s) as NOT_PROVIDED, not zero', async (cibilScore) => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, cibilScore });
    expect(res.status).toBe(201);
    expect(res.body.data.cibil).toEqual({ score: null, source: 'NOT_PROVIDED', verificationStatus: 'NOT_PROVIDED' });
  });

  it.each([[0], [299], [901], [735.5], ['735'], [true]])('rejects invalid score %s with 400', async (cibilScore) => {
    const { app, borrower } = await world();
    const res = await submit(app, borrower, { ...loanBody, cibilScore });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('cibilScore');
    expect(app.repositories.loans.rows.size).toBe(0);
  });

  it.each([
    ['recommendedAmount', { recommendedAmount: 100000 }],
    ['lenderId', { lenderId: '665f1c2e8b3a4d0012a1b2c3' }],
    ['approvedAmount', { approvedAmount: 100000 }],
    ['repaymentHistoryScore', { repaymentHistoryScore: 99 }],
    ['cibilVerificationStatus', { cibil: { score: 800, verificationStatus: 'VERIFIED' } }],
  ])('rejects client-supplied %s', async (_n, extra) => {
    const { app, borrower } = await world();
    expect((await submit(app, borrower, { ...loanBody, ...extra })).status).toBe(400);
  });
});

describe('lender review list', () => {
  it('includes borrower/business, financial snapshot, CIBIL, risk and recommendation; masks PAN; hides contact data', async () => {
    const { app, borrower, lender } = await world();
    await submit(app, borrower, { ...loanBody, cibilScore: 760 });
    const res = await request(app).get('/api/v1/lender/applications?status=PENDING_LENDER_DECISION').set(lender.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(1);
    const item = res.body.data[0];
    expect(item.review).toMatchObject({
      borrower: { name: 'Test', businessName: 'Aarav Traders', businessType: 'PROPRIETORSHIP', yearsOperating: 3, city: 'Vijayawada', state: 'Andhra Pradesh', panMasked: 'XXXXXX234F' },
      financials: { monthlyRevenue: 150000, monthlyBusinessExpenses: 105000, existingMonthlyEmi: 5000 },
      cibil: { score: 760, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' },
      assessment: { status: 'COMPLETED' },
      risk: { riskCategory: 'MEDIUM', modelVersion: 'test-model-1' },
      recommendation: { policy: 'HACKATHON_DEMO_POLICY' },
    });
    expect(item.review.risk.topFactors.length).toBeGreaterThan(0);
    expect(item.review.risk.imputedFeatures.map((f: { feature: string }) => f.feature)).toContain('repaymentHistoryScore');
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('ABCDE1234F');
    expect(text).not.toContain('9876543210');
    expect(text).not.toMatch(/passwordHash|argon2|accessToken/);
  });

  it('is LENDER/ADMIN only', async () => {
    const { app, borrower, auditor, admin } = await world();
    await submit(app, borrower);
    expect((await request(app).get('/api/v1/lender/applications').set(borrower.auth)).status).toBe(403);
    expect((await request(app).get('/api/v1/lender/applications').set(auditor.auth)).status).toBe(403);
    expect((await request(app).get('/api/v1/lender/applications')).status).toBe(401);
    expect((await request(app).get('/api/v1/lender/applications').set(admin.auth)).body.meta.total).toBe(1);
    expect((await request(app).get('/api/v1/lender/dashboard').set(admin.auth)).status).toBe(200);
  });
});

describe('PATCH /lender/applications/:loanId/decision', () => {
  async function pending(opts: Parameters<typeof world>[0] = {}) {
    const w = await world(opts);
    const res = await submit(w.app, w.borrower);
    expect(res.body.data.status).toBe('PENDING_LENDER_DECISION');
    return { ...w, loanId: res.body.data.id as string };
  }

  it('approves the full amount and stores the decision with the authenticated lender', async () => {
    const { app, lender, loanId } = await pending();
    const res = await decide(app, lender, loanId, { decision: 'APPROVE', approvedAmount: 100000, decisionNotes: 'Good cash flow' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ loanId, status: 'APPROVED', decision: 'APPROVE', approvedAmount: 100000, decisionNotes: 'Good cash flow', decidedBy: lender.id });
    expect(Date.parse(res.body.data.decidedAt)).not.toBeNaN();
    const loan = app.repositories.loans.rows.get(loanId)!;
    expect(loan).toMatchObject({ status: 'APPROVED', decision: 'APPROVE', approvedAmount: 100000, assignedLenderId: lender.id, decisionId: res.body.data.decisionId });
    const record = [...app.repositories.loanDecisions.rows.values()][0]!;
    expect(record).toMatchObject({ lenderId: lender.id, riskAssessmentId: loan.riskAssessmentId });
    expect(loan.status).not.toBe('ACTIVE'); // approval is not disbursement
  });

  it('approves a reduced amount', async () => {
    const { app, lender, loanId } = await pending();
    const res = await decide(app, lender, loanId, { decision: 'APPROVE', approvedAmount: 75000, decisionNotes: 'Reduced starter amount' });
    expect(res.body.data).toMatchObject({ status: 'APPROVED', approvedAmount: 75000 });
  });

  it('rejects an application', async () => {
    const { app, lender, loanId, borrower } = await pending();
    const res = await decide(app, lender, loanId, { decision: 'REJECT', decisionNotes: 'Insufficient repayment capacity' });
    expect(res.body.data).toMatchObject({ status: 'REJECTED', decision: 'REJECT', approvedAmount: null });
    const mine = await request(app).get(`/api/v1/loans/${loanId}`).set(borrower.auth);
    expect(mine.body.data).toMatchObject({ status: 'REJECTED', decision: 'REJECT' });
  });

  it('ignores a lenderId in the body (rejected as unknown field)', async () => {
    const { app, lender, loanId } = await pending();
    const res = await decide(app, lender, loanId, { decision: 'REJECT', decisionNotes: 'No', lenderId: '665f1c2e8b3a4d0012a1b2c3' });
    expect(res.status).toBe(400);
  });

  it.each([
    ['amount above requested', { decision: 'APPROVE', approvedAmount: 100001, decisionNotes: 'ok ok' }, 422],
    ['zero amount', { decision: 'APPROVE', approvedAmount: 0, decisionNotes: 'ok ok' }, 400],
    ['decimal amount', { decision: 'APPROVE', approvedAmount: 5000.5, decisionNotes: 'ok ok' }, 400],
    ['infinite amount', { decision: 'APPROVE', approvedAmount: 'Infinity', decisionNotes: 'ok ok' }, 400],
    ['missing amount', { decision: 'APPROVE', decisionNotes: 'ok ok' }, 400],
    ['reject with amount', { decision: 'REJECT', approvedAmount: 50000, decisionNotes: 'ok ok' }, 400],
    ['missing notes', { decision: 'REJECT' }, 400],
    ['unknown decision', { decision: 'MAYBE', decisionNotes: 'ok ok' }, 400],
  ])('rejects %s', async (_n, body, status) => {
    const { app, lender, loanId } = await pending();
    const res = await decide(app, lender, loanId, body);
    expect(res.status).toBe(status);
    expect(app.repositories.loans.rows.get(loanId)!.status).toBe('PENDING_LENDER_DECISION');
    expect(app.repositories.loanDecisions.rows.size).toBe(0);
  });

  it('enforces the optional LENDER_MAX_APPROVAL_AMOUNT ceiling', async () => {
    const { app, lender, loanId } = await pending({ env: { LENDER_MAX_APPROVAL_AMOUNT: '60000' } });
    expect((await decide(app, lender, loanId, { decision: 'APPROVE', approvedAmount: 70000, decisionNotes: 'ok ok' })).status).toBe(422);
    expect((await decide(app, lender, loanId, { decision: 'APPROVE', approvedAmount: 60000, decisionNotes: 'ok ok' })).status).toBe(200);
  });

  it('prevents a second decision (409) and hides the decided loan from other lenders', async () => {
    const { app, lender, loanId } = await pending();
    expect((await decide(app, lender, loanId, { decision: 'APPROVE', approvedAmount: 50000, decisionNotes: 'ok ok' })).status).toBe(200);
    const again = await decide(app, lender, loanId, { decision: 'REJECT', decisionNotes: 'changed my mind' });
    expect(again.status).toBe(409);
    const other = await createUser(app, 'LENDER');
    expect((await decide(app, other, loanId, { decision: 'REJECT', decisionNotes: 'mine' })).status).toBe(404);
    expect(app.repositories.loanDecisions.rows.size).toBe(1);
  });

  it('lets exactly one of two concurrent conflicting decisions win', async () => {
    const { app, lender, loanId } = await pending();
    const other = await createUser(app, 'LENDER');
    const [a, b] = await Promise.all([
      decide(app, lender, loanId, { decision: 'APPROVE', approvedAmount: 100000, decisionNotes: 'approve' }),
      decide(app, other, loanId, { decision: 'REJECT', decisionNotes: 'reject' }),
    ]);
    // The loser gets 409 (decision already recorded) or 404 (the loan is now assigned to the
    // winning lender and no longer in the shared queue). Either way only one decision exists.
    const statuses = [a.status, b.status].sort();
    expect(statuses[0]).toBe(200);
    expect([404, 409]).toContain(statuses[1]);
    expect(app.repositories.loanDecisions.rows.size).toBe(1);
    const loan = app.repositories.loans.rows.get(loanId)!;
    expect(loan.decisionId).toBe([...app.repositories.loanDecisions.rows.keys()][0]);
  });

  it('rejects deciding a loan that is not yet decision-ready (409)', async () => {
    const down = fakeMlClient(() => { throw new AppError(503, 'ML_UNAVAILABLE', 'down'); });
    const { app, borrower, lender } = await world({ ml: down });
    const res = await submit(app, borrower);
    expect(res.body.data.status).toBe('SUBMITTED');
    const r = await decide(app, lender, res.body.data.id, { decision: 'APPROVE', approvedAmount: 1000, decisionNotes: 'ok ok' });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('INVALID_STATE_TRANSITION');
  });

  it('allows a decision on a manual-review (NEEDS_REVIEW) application', async () => {
    const app = testApp({ mlClient: fakeMlClient() });
    const admin = await createUser(app, 'ADMIN');
    const borrower = await createUser(app, 'BORROWER', { monthlyRevenue: 100000, monthlyBusinessExpenses: 99500 });
    const lender = await createUser(app, 'LENDER');
    await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
    const res = await submit(app, borrower);
    expect(res.body.data.assessmentStatus).toBe('NEEDS_REVIEW');
    const r = await decide(app, lender, res.body.data.id, { decision: 'REJECT', decisionNotes: 'Insufficient cash flow' });
    expect(r.body.data).toMatchObject({ status: 'REJECTED', riskAssessmentId: null });
  });

  it('is LENDER/ADMIN only', async () => {
    const { app, borrower, auditor, admin, loanId } = await pending();
    const body = { decision: 'APPROVE', approvedAmount: 1000, decisionNotes: 'ok ok' };
    expect((await request(app).patch(`/api/v1/lender/applications/${loanId}/decision`).send(body)).status).toBe(401);
    expect((await decide(app, borrower, loanId, body)).status).toBe(403);
    expect((await decide(app, auditor, loanId, body)).status).toBe(403);
    expect((await decide(app, admin, loanId, body)).status).toBe(200);
  });

  it('returns 400 for a malformed id and 404 for an unknown loan', async () => {
    const { app, lender } = await pending();
    const body = { decision: 'REJECT', decisionNotes: 'no no' };
    expect((await decide(app, lender, 'abc', body)).status).toBe(400);
    expect((await decide(app, lender, '665f1c2e8b3a4d0012a1b2c3', body)).status).toBe(404);
  });

  it('end-to-end: register -> loan -> automatic ML -> lender list -> decision', async () => {
    const ml = fakeMlClient((f) => mlPrediction(f, { riskCategory: 'LOW', defaultProbability: 0.05 }));
    const { app, borrower, lender } = await world({ ml });
    const loan = await submit(app, borrower, { ...loanBody, cibilScore: 780 });
    expect(loan.body.data.risk.recommendation.amount).toBeGreaterThan(0);
    const list = await request(app).get('/api/v1/lender/applications').set(lender.auth);
    expect(list.body.data[0].review.recommendation.amount).toBe(loan.body.data.risk.recommendation.amount);
    const d = await decide(app, lender, loan.body.data.id, { decision: 'APPROVE', approvedAmount: loan.body.data.risk.recommendation.amount, decisionNotes: 'As recommended' });
    expect(d.body.data.status).toBe('APPROVED');
    const dash = await request(app).get('/api/v1/borrower/dashboard').set(borrower.auth);
    expect(dash.body.data.approvedApplications).toBe(1);
  });
});

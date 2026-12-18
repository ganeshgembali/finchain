import mongoose, { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createMongoRepositories } from '../../src/container.js';
import { argon2idHasher } from '../../src/modules/auth/service/password.service.js';
import { BorrowerProfileModel } from '../../src/modules/borrowers/model/borrowerProfile.model.js';
import { LoanApplicationModel } from '../../src/modules/loans/model/loanApplication.model.js';
import type { NewLoanApplication } from '../../src/modules/loans/types/loan.types.js';
import { DuplicateKeyError } from '../../src/shared/errors.js';
import { generateLoanNumber } from '../../src/modules/loans/service/loanNumber.js';
import { createLogger } from '../../src/utils/logger.js';
import { pingDatabase } from '../../src/database/mongo.js';
import { PASSWORD, lenderFields, testConfig, uniqueEmail, validProduct, validProfile } from '../helpers.js';
import { buildAllIndexes, connectTestDatabase, disconnectTestDatabase, hasTestDatabase } from './mongo.js';

// Real MongoDB. Skipped (not failed) when MONGODB_TEST_URI is not configured.
// FerretDB 1.24 (used for local runs without MongoDB) returns 0 when a $group has two $sum
// accumulators, so amount sums can only be verified against real MongoDB.
const amountsVerifiable = process.env.MONGODB_TEST_COMPAT !== 'ferretdb';
// FerretDB's SQLite handler does not serialize concurrent findAndModify/update calls on one
// document (verified with the raw driver), so atomicity can only be verified on real MongoDB.
const atomicityVerifiable = amountsVerifiable;

describe.skipIf(!hasTestDatabase)('MongoDB integration (real database, real repositories)', () => {
  const repos = createMongoRepositories();

  beforeAll(async () => {
    await connectTestDatabase();
    await buildAllIndexes();
  });
  afterAll(disconnectTestDatabase);

  const newLoan = (over: Partial<NewLoanApplication> = {}): NewLoanApplication => ({
    loanNumber: generateLoanNumber(),
    borrowerId: new Types.ObjectId().toHexString(),
    loanProductId: new Types.ObjectId().toHexString(),
    requestedAmount: 50000,
    purpose: 'Integration test',
    tenureMonths: 12,
    status: 'SUBMITTED',
    monthlyIncome: 40000,
    existingMonthlyObligations: 0,
    repaymentHistoryScore: null,
    incomeStability: null,
    cashFlowVariability: null,
    financialSnapshot: { monthlyRevenue: 90000, monthlyBusinessExpenses: 50000, existingMonthlyEmi: 0, estimatedMonthlyCashFlow: 40000 },
    cibil: { score: null, source: 'NOT_PROVIDED', verificationStatus: 'NOT_PROVIDED' },
    ...over,
  });

  describe('indexes', () => {
    const indexKeys = async (collection: string) =>
      (await mongoose.connection.collection(collection).indexes()).map((i) => ({ key: Object.keys(i.key as object)[0]!, unique: !!i.unique, all: i.key }));

    it('loanApplications has the required indexes', async () => {
      const idx = await indexKeys('loanApplications');
      expect(idx.find((i) => i.key === 'loanNumber')?.unique).toBe(true);
      for (const k of ['borrowerId', 'loanProductId', 'status', 'applicationDate', 'assignedLenderId']) {
        expect(idx.some((i) => i.key === k), k).toBe(true);
      }
    });
    it('declares unique indexes for identifiers', async () => {
      expect((await indexKeys('users')).find((i) => i.key === 'email')?.unique).toBe(true);
      expect((await indexKeys('loanProducts')).find((i) => i.key === 'productId')?.unique).toBe(true);
      expect((await indexKeys('borrowerProfiles')).find((i) => i.key === 'userId')?.unique).toBe(true);
      expect((await indexKeys('identityCredentials')).find((i) => i.key === 'credentialId')?.unique).toBe(true);
      expect((await indexKeys('refreshTokens')).find((i) => i.key === 'jti')?.unique).toBe(true);
    });
  });

  describe('uniqueness', () => {
    it('rejects a duplicate loanNumber', async () => {
      const a = newLoan();
      await repos.loans.create(a);
      await expect(repos.loans.create(newLoan({ loanNumber: a.loanNumber }))).rejects.toBeInstanceOf(DuplicateKeyError);
    });
    it('rejects duplicate emails (case-insensitive) and product identifiers', async () => {
      const email = uniqueEmail('dup');
      await repos.users.create({ email, name: 'A', passwordHash: 'x', role: 'BORROWER' });
      await expect(repos.users.create({ email: email.toUpperCase(), name: 'B', passwordHash: 'x', role: 'BORROWER' })).rejects.toBeInstanceOf(DuplicateKeyError);
      await repos.loanProducts.create({ ...validProduct, productId: 'DUP-1', status: 'ACTIVE' });
      await expect(repos.loanProducts.create({ ...validProduct, productId: 'dup-1', status: 'ACTIVE' })).rejects.toBeInstanceOf(DuplicateKeyError);
    });
    it('keeps exactly one profile per user under concurrent creates', async () => {
      const userId = new Types.ObjectId().toHexString();
      const results = await Promise.allSettled(
        Array.from({ length: 6 }, (_, i) => repos.borrowerProfiles.create(userId, { ...validProfile, monthlyRevenue: 100000 + i } as never)),
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await BorrowerProfileModel.countDocuments({ userId })).toBe(1);
    });

    it('rejects duplicate mobile numbers but allows many users without one (sparse index)', async () => {
      await repos.users.create({ email: uniqueEmail('m1'), name: 'A', passwordHash: 'x', role: 'BORROWER', mobile: '9123456780' });
      await expect(
        repos.users.create({ email: uniqueEmail('m2'), name: 'B', passwordHash: 'x', role: 'BORROWER', mobile: '9123456780' }),
      ).rejects.toMatchObject({ field: 'mobile' });
      await repos.users.create({ email: uniqueEmail('n1'), name: 'C', passwordHash: 'x', role: 'BORROWER' });
      await repos.users.create({ email: uniqueEmail('n2'), name: 'D', passwordHash: 'x', role: 'BORROWER' });
    });

    it('allows only one decision per loan (unique index)', async () => {
      const loanId = new Types.ObjectId().toHexString();
      const d = { loanId, lenderId: new Types.ObjectId().toHexString(), decision: 'REJECT' as const, approvedAmount: null, decisionNotes: 'no', riskAssessmentId: null, decidedAt: new Date() };
      const results = await Promise.allSettled([repos.loanDecisions.create(d), repos.loanDecisions.create({ ...d, decision: 'APPROVE', approvedAmount: 1000 })]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.find((r) => r.status === 'rejected')).toMatchObject({ reason: expect.any(DuplicateKeyError) });
    });

    it('stores and reads back CIBIL, financial snapshot and assessment status', async () => {
      const loan = await repos.loans.create(newLoan({ cibil: { score: 735, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' } }));
      await repos.loans.setAssessment(loan.id, 'FAILED', 'ML_UNAVAILABLE: test');
      const stored = await repos.loans.findById(loan.id);
      expect(stored).toMatchObject({
        cibil: { score: 735, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' },
        financialSnapshot: { estimatedMonthlyCashFlow: 40000 },
        assessmentStatus: 'FAILED',
        assessmentMessage: 'ML_UNAVAILABLE: test',
        version: 0, // assessment metadata does not bump the workflow version
      });
      const t = await repos.loans.transition(loan.id, 'SUBMITTED', 'PENDING_LENDER_DECISION', { assessmentStatus: 'NEEDS_REVIEW', approvedAmount: null });
      expect(t).toMatchObject({ status: 'PENDING_LENDER_DECISION', assessmentStatus: 'NEEDS_REVIEW', version: 1 });
    });
  });

  describe('optimistic concurrency and atomic transitions', () => {
    it.skipIf(!atomicityVerifiable)('updateIfVersion lets exactly one of two concurrent writers win', async () => {
      const loan = await repos.loans.create(newLoan());
      const [a, b] = await Promise.all([
        repos.loans.updateIfVersion(loan.id, 0, { purpose: 'Writer A' }),
        repos.loans.updateIfVersion(loan.id, 0, { purpose: 'Writer B' }),
      ]);
      expect([a, b].filter(Boolean)).toHaveLength(1);
      const stored = await repos.loans.findById(loan.id);
      expect(stored?.version).toBe(1);
      expect(['Writer A', 'Writer B']).toContain(stored?.purpose);
    });

    it('a stale expectedVersion is rejected without changing the loan', async () => {
      const loan = await repos.loans.create(newLoan());
      await repos.loans.transition(loan.id, 'SUBMITTED', 'ASSESSED');
      expect(await repos.loans.transition(loan.id, 'ASSESSED', 'PENDING_LENDER_DECISION', {}, 0)).toBeNull();
      expect((await repos.loans.findById(loan.id))?.status).toBe('ASSESSED');
      expect((await repos.loans.transition(loan.id, 'ASSESSED', 'PENDING_LENDER_DECISION', {}, 1))?.version).toBe(2);
    });

    it.skipIf(!atomicityVerifiable)('concurrent identical transitions: exactly one succeeds', async () => {
      const loan = await repos.loans.create(newLoan());
      const results = await Promise.all(
        Array.from({ length: 8 }, () => repos.loans.transition(loan.id, 'SUBMITTED', 'ASSESSED')),
      );
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await repos.loans.findById(loan.id)).toMatchObject({ status: 'ASSESSED', version: 1 });
    });

    it.skipIf(!atomicityVerifiable)('conflicting transitions from the same state cannot both apply', async () => {
      const loan = await repos.loans.create(newLoan({ status: 'PENDING_LENDER_DECISION' }));
      const [approve, reject] = await Promise.all([
        repos.loans.transition(loan.id, 'PENDING_LENDER_DECISION', 'APPROVED'),
        repos.loans.transition(loan.id, 'PENDING_LENDER_DECISION', 'REJECTED'),
      ]);
      expect([approve, reject].filter(Boolean)).toHaveLength(1);
    });

    it('Mongoose document.save() detects a concurrent modification (VersionError)', async () => {
      const loan = await repos.loans.create(newLoan());
      const first = await LoanApplicationModel.findById(loan.id);
      const second = await LoanApplicationModel.findById(loan.id);
      first!.purpose = 'First change';
      await first!.save();
      second!.purpose = 'Second change';
      await expect(second!.save()).rejects.toMatchObject({ name: 'VersionError' });
      expect((await repos.loans.findById(loan.id))?.purpose).toBe('First change');
    });

    it('transition sets referenced ids and bumps __v', async () => {
      const loan = await repos.loans.create(newLoan());
      const risk = new Types.ObjectId().toHexString();
      const t = await repos.loans.transition(loan.id, 'SUBMITTED', 'ASSESSED', { riskAssessmentId: risk });
      expect(t).toMatchObject({ status: 'ASSESSED', riskAssessmentId: risk, version: 1 });
    });
  });

  describe('queries and aggregation', () => {
    it('lists with filters, sorting, pagination and lender scope', async () => {
      const borrowerId = new Types.ObjectId().toHexString();
      const lenderId = new Types.ObjectId().toHexString();
      const otherLender = new Types.ObjectId().toHexString();
      const productId = new Types.ObjectId().toHexString();
      const mk = (amount: number, over: Partial<NewLoanApplication> = {}) =>
        repos.loans.create(newLoan({ borrowerId, loanProductId: productId, requestedAmount: amount, ...over }));
      const l1 = await mk(10000);
      const l2 = await mk(30000);
      const l3 = await mk(20000, { status: 'ACTIVE' });
      const l4 = await mk(40000);
      await LoanApplicationModel.updateOne({ _id: l4.id }, { assignedLenderId: otherLender });
      void l1; void l2; void l3;

      const sort = { field: 'requestedAmount', order: 'asc' } as const;
      const mine = await repos.loans.list({ borrowerId }, sort, { page: 1, limit: 2 });
      expect(mine.total).toBe(4);
      expect(mine.items.map((l) => l.requestedAmount)).toEqual([10000, 20000]);
      const page2 = await repos.loans.list({ borrowerId }, sort, { page: 2, limit: 2 });
      expect(page2.items.map((l) => l.requestedAmount)).toEqual([30000, 40000]);

      expect((await repos.loans.list({ borrowerId, statuses: ['ACTIVE'] }, sort, { page: 1, limit: 10 })).total).toBe(1);
      expect((await repos.loans.list({ borrowerId, loanProductId: productId }, sort, { page: 1, limit: 10 })).total).toBe(4);

      // Lender scope: open + unassigned (l1, l2). l3 is ACTIVE (closed), l4 belongs to another lender.
      const scoped = await repos.loans.list({ borrowerId, lenderScope: lenderId }, sort, { page: 1, limit: 10 });
      expect(scoped.items.map((l) => l.requestedAmount)).toEqual([10000, 30000]);
      const forOther = await repos.loans.list({ borrowerId, lenderScope: otherLender }, sort, { page: 1, limit: 10 });
      expect(forOther.items.map((l) => l.requestedAmount)).toEqual([10000, 30000, 40000]);

      const future = new Date(Date.now() + 3_600_000);
      expect((await repos.loans.list({ borrowerId, from: future }, sort, { page: 1, limit: 10 })).total).toBe(0);
    });

    it('summarize aggregates counts and amounts from stored data', async () => {
      const borrowerId = new Types.ObjectId().toHexString();
      await repos.loans.create(newLoan({ borrowerId, requestedAmount: 10000 }));
      await repos.loans.create(newLoan({ borrowerId, requestedAmount: 25000 }));
      await repos.loans.create(newLoan({ borrowerId, requestedAmount: 5000, status: 'APPROVED' }));
      const s = await repos.loans.summarize({ borrowerId });
      expect(s.total).toBe(3);
      expect({ SUBMITTED: s.byStatus.SUBMITTED?.count, APPROVED: s.byStatus.APPROVED?.count }).toEqual({ SUBMITTED: 2, APPROVED: 1 });
      if (amountsVerifiable) {
        expect(s).toEqual({
          total: 3,
          totalRequestedAmount: 40000,
          byStatus: { SUBMITTED: { count: 2, requestedAmount: 35000 }, APPROVED: { count: 1, requestedAmount: 5000 } },
        });
      }
      expect(await repos.loans.summarize({ borrowerId: new Types.ObjectId().toHexString() })).toEqual({ total: 0, totalRequestedAmount: 0, byStatus: {} });
    });
  });

  describe('end-to-end API on real MongoDB', () => {
    it('register -> profile -> product -> loan -> list -> dashboards', async () => {
      const config = testConfig({ MONGODB_URI: process.env.MONGODB_TEST_URI });
      const app = createApp({ config, logger: createLogger(config), pingDatabase, repositories: repos });
      const api = '/api/v1';

      expect((await request(app).get(`${api}/health/ready`)).body.data.checks.database).toBe('up');

      const adminEmail = uniqueEmail('admin');
      await repos.users.create({ email: adminEmail, name: 'Admin', role: 'ADMIN', passwordHash: await argon2idHasher.hash(PASSWORD) });
      const admin = (await request(app).post(`${api}/auth/login`).send({ email: adminEmail, password: PASSWORD })).body.data.accessToken;
      const reg = (role: string) =>
        request(app).post(`${api}/auth/register`).send({ email: uniqueEmail(role), password: PASSWORD, name: 'T', role, ...(role === 'LENDER' ? lenderFields : validProfile) });
      const borrowerRes = await reg('BORROWER');
      const lenderRes = await reg('LENDER');
      expect(borrowerRes.status).toBe(201);
      const b = { Authorization: `Bearer ${borrowerRes.body.data.accessToken}` };
      const l = { Authorization: `Bearer ${lenderRes.body.data.accessToken}` };

      const refresh = await request(app).post(`${api}/auth/refresh`).set('Cookie', (borrowerRes.headers['set-cookie'] as unknown as string[])[0]!.split(';')[0]!);
      expect(refresh.status).toBe(200);

      expect((await request(app).post(`${api}/loan-products`).set('Authorization', `Bearer ${admin}`).send(validProduct)).status).toBe(201);
      expect((await request(app).put(`${api}/borrower/profile`).set(b).send({ city: 'Guntur' })).status).toBe(200);
      const lenderPendingBefore = (await request(app).get(`${api}/lender/dashboard`).set(l)).body.data.pendingApplications as number;
      const loan = await request(app).post(`${api}/loans`).set(b).send({ productId: 'TEST-LOAN', requestedAmount: 100000, purpose: 'Equipment purchase', tenureMonths: 12 });
      expect(loan.status).toBe(201);
      expect(loan.body.data.product.productId).toBe('TEST-LOAN');

      expect((await request(app).get(`${api}/loans/${loan.body.data.id}`).set(b)).body.data.loanNumber).toBe(loan.body.data.loanNumber);
      expect((await request(app).get(`${api}/loans?productId=TEST-LOAN&status=SUBMITTED`).set(l)).body.meta.total).toBe(1);
      const bd = await request(app).get(`${api}/borrower/dashboard`).set(b);
      expect(bd.body.data).toMatchObject({ totalApplications: 1, pendingApplications: 1 });
      if (amountsVerifiable) expect(bd.body.data.totalRequestedAmount).toBe(100000);
      // The lender scope spans every borrower, so compare against the count before submission.
      const ld = await request(app).get(`${api}/lender/dashboard`).set(l);
      expect(ld.body.data.pendingApplications).toBe(lenderPendingBefore + 1);
      expect(ld.body.data.recentSubmissions.some((x: { id: string }) => x.id === loan.body.data.id)).toBe(true);
    });
  });
});

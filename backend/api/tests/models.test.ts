import { Error as MongooseError } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { RefreshTokenModel } from '../src/modules/auth/model/refreshToken.model.js';
import { BorrowerProfileModel } from '../src/modules/borrowers/model/borrowerProfile.model.js';
import { IdentityCredentialModel } from '../src/modules/identity/model/identityCredential.model.js';
import { LoanProductModel } from '../src/modules/loanProducts/model/loanProduct.model.js';
import { LoanApplicationModel } from '../src/modules/loans/model/loanApplication.model.js';
import { UserModel } from '../src/modules/users/model/user.model.js';
import { LenderProfileModel } from '../src/modules/lenders/model/lenderProfile.model.js';
import { LoanDecisionModel } from '../src/modules/decisions/model/loanDecision.model.js';

/** Runs async validation and returns the ValidationError (or undefined). No database needed. */
async function validationErrors(doc: { validate(): Promise<void> }) {
  try {
    await doc.validate();
    return undefined;
  } catch (e) {
    expect(e).toBeInstanceOf(MongooseError.ValidationError);
    return (e as MongooseError.ValidationError).errors;
  }
}

const hasIndex = (m: { schema: { indexes(): [Record<string, unknown>, Record<string, unknown>?][] } }, key: string, opts?: object) =>
  m.schema.indexes().some(([f, o]) => key in f && (!opts || Object.entries(opts).every(([k, v]) => o?.[k] === v)));

const oid = '665f1c2e8b3a4d0012a1b2c3';

// Schema-level checks only: no database connection is involved.
describe('mongoose schemas (validation and indexes, no database)', () => {
  it('User rejects invalid roles/statuses and normalizes email', async () => {
    const errors = await validationErrors(
      new UserModel({ email: 'x@y.test', name: 'N', passwordHash: 'h', role: 'ROOT', status: 'WHATEVER' }),
    );
    expect(errors?.role).toBeDefined();
    expect(errors?.status).toBeDefined();
    const ok = new UserModel({ email: '  Foo@Bar.TEST ', name: 'N', passwordHash: 'h', role: 'BORROWER' });
    expect(await validationErrors(ok)).toBeUndefined();
    expect(ok.email).toBe('foo@bar.test');
    expect(ok.status).toBe('ACTIVE');
  });

  it('User declares unique email and role indexes', () => {
    expect(hasIndex(UserModel, 'email', { unique: true })).toBe(true);
    expect(hasIndex(UserModel, 'role')).toBe(true);
  });

  it('RefreshToken has a unique jti and a TTL index on expiresAt', () => {
    expect(hasIndex(RefreshTokenModel, 'jti', { unique: true })).toBe(true);
    expect(hasIndex(RefreshTokenModel, 'expiresAt', { expireAfterSeconds: 0 })).toBe(true);
  });

  it('IdentityCredential requires fields and has a unique credentialId', async () => {
    const errors = await validationErrors(new IdentityCredentialModel({}));
    for (const f of ['credentialId', 'subject', 'subjectRole', 'issuer', 'issuedAt', 'expiresAt', 'keyId', 'signature']) {
      expect(errors?.[f], f).toBeDefined();
    }
    expect(hasIndex(IdentityCredentialModel, 'credentialId', { unique: true })).toBe(true);
  });

  describe('BorrowerProfile', () => {
    const valid = {
      userId: oid, businessName: 'Aarav Traders', businessType: 'PROPRIETORSHIP',
      monthlyRevenue: 150000, monthlyBusinessExpenses: 90000, existingMonthlyEmi: 5000,
    };
    it('accepts a valid profile and enforces one profile per user', async () => {
      expect(await validationErrors(new BorrowerProfileModel(valid))).toBeUndefined();
      expect(hasIndex(BorrowerProfileModel, 'userId', { unique: true })).toBe(true);
    });
    it('has no client-writable risk or repayment fields', () => {
      for (const f of ['repaymentHistoryScore', 'incomeStability', 'cashFlowVariability', 'riskScore']) {
        expect(BorrowerProfileModel.schema.path(f), f).toBeUndefined();
      }
    });
    it.each([
      ['monthlyRevenue', -1], ['monthlyRevenue', 10.5], ['existingMonthlyEmi', -1],
      ['monthlyBusinessExpenses', 1.5], ['businessType', 'PILOT'], ['pan', '1234'], ['postalCode', '12'],
    ])('rejects %s = %s', async (field, value) => {
      const errors = await validationErrors(new BorrowerProfileModel({ ...valid, [field]: value }));
      expect(errors?.[field]).toBeDefined();
    });
  });

  describe('LenderProfile and LoanDecision', () => {
    it('enforces one lender profile per user and one decision per loan', () => {
      expect(hasIndex(LenderProfileModel, 'userId', { unique: true })).toBe(true);
      expect(hasIndex(LoanDecisionModel, 'loanId', { unique: true })).toBe(true);
    });
    it('validates decisions', async () => {
      const errors = await validationErrors(new LoanDecisionModel({ loanId: oid, lenderId: oid, decision: 'MAYBE', approvedAmount: 1.5 }));
      for (const f of ['decision', 'approvedAmount', 'decisionNotes', 'decidedAt']) expect(errors?.[f], f).toBeDefined();
    });
  });

  it('User has a sparse unique mobile index', () => {
    expect(UserModel.schema.indexes().some(([f, o]) => f.mobile === 1 && o?.unique && o?.sparse)).toBe(true);
  });

  describe('LoanProduct', () => {
    const valid = {
      productId: 'edu-loan', name: 'Education', minimumAmount: 1000, maximumAmount: 5000,
      minimumTenureMonths: 3, maximumTenureMonths: 12, interestRate: 9.5,
    };
    it('normalizes productId and has a unique index', async () => {
      const doc = new LoanProductModel(valid);
      expect(await validationErrors(doc)).toBeUndefined();
      expect(doc.productId).toBe('EDU-LOAN');
      expect(doc.status).toBe('ACTIVE');
      expect(hasIndex(LoanProductModel, 'productId', { unique: true })).toBe(true);
      expect(hasIndex(LoanProductModel, 'status')).toBe(true);
    });
    it.each([
      ['minimumAmount', 0], ['maximumAmount', 10.5], ['minimumTenureMonths', 0], ['maximumTenureMonths', 121],
      ['interestRate', -1], ['interestRate', 37], ['productId', 'a b'], ['status', 'GONE'],
    ])('rejects %s = %s', async (field, value) => {
      expect((await validationErrors(new LoanProductModel({ ...valid, [field]: value })))?.[field]).toBeDefined();
    });
  });

  describe('LoanApplication', () => {
    const valid = {
      loanNumber: 'UF-20250309-ABCDEFGH', borrowerId: oid, loanProductId: oid, requestedAmount: 50000,
      purpose: 'Equipment', tenureMonths: 12, monthlyIncome: 40000, existingMonthlyObligations: 0,
      repaymentHistoryScore: 80, incomeStability: 70, cashFlowVariability: 20,
    };
    it('accepts a valid application with defaults', async () => {
      const doc = new LoanApplicationModel(valid);
      expect(await validationErrors(doc)).toBeUndefined();
      expect(doc.status).toBe('SUBMITTED');
      expect(doc.riskAssessmentId).toBeNull();
      expect(doc.assignedLenderId).toBeNull();
      expect(doc.decisionId).toBeNull();
      expect(doc.cibil).toMatchObject({ score: null, source: 'NOT_PROVIDED', verificationStatus: 'NOT_PROVIDED' });
      expect(doc.assessmentStatus).toBe('PENDING');
      expect(new LoanApplicationModel({ ...valid, repaymentHistoryScore: undefined }).repaymentHistoryScore).toBeNull();
      expect(doc.applicationDate).toBeInstanceOf(Date);
    });
    it('declares the required indexes', () => {
      expect(hasIndex(LoanApplicationModel, 'loanNumber', { unique: true })).toBe(true);
      for (const k of ['borrowerId', 'loanProductId', 'status', 'applicationDate', 'assignedLenderId']) {
        expect(hasIndex(LoanApplicationModel, k), k).toBe(true);
      }
    });
    it('enables optimistic concurrency', () => {
      expect(LoanApplicationModel.schema.get('optimisticConcurrency')).toBe(true);
    });
    it.each([[299], [901], [700.5]])('rejects CIBIL score %s', async (score) => {
      const errors = await validationErrors(new LoanApplicationModel({ ...valid, cibil: { score, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' } }));
      expect(errors?.['cibil.score']).toBeDefined();
    });
    it.each([
      ['loanNumber', 'bad'], ['requestedAmount', 0], ['requestedAmount', 1.5], ['purpose', 'ab'],
      ['tenureMonths', 0], ['status', 'WHATEVER'], ['monthlyIncome', 0], ['repaymentHistoryScore', 101],
      ['assessmentStatus', 'DONE'], ['decision', 'MAYBE'], ['approvedAmount', 0],
    ])('rejects %s = %s', async (field, value) => {
      expect((await validationErrors(new LoanApplicationModel({ ...valid, [field]: value })))?.[field]).toBeDefined();
    });
  });
});

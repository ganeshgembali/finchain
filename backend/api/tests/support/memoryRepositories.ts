import { Types } from 'mongoose';
import type {
  BorrowerBusinessDetails,
  BorrowerProfile,
  BorrowerProfileInput,
  BorrowerProfileRepository,
} from '../../src/modules/borrowers/types/borrower.types.js';
import type { LoanDecision, LoanDecisionRepository, NewLoanDecision } from '../../src/modules/decisions/types/decision.types.js';
import type { LenderProfile, LenderProfileRepository } from '../../src/modules/lenders/types/lender.types.js';
import type { LoanProduct, LoanProductFields, LoanProductPatch, LoanProductRepository, ProductStatus } from '../../src/modules/loanProducts/types/loanProduct.types.js';
import {
  LENDER_OPEN_STATUSES,
  type LoanApplication,
  type LoanFilter,
  type LoanRepository,
  type LoanSort,
  type LoanStatus,
  type LoanSummary,
  type NewLoanApplication,
  type TransitionExtras,
  type AssessmentStatus,
} from '../../src/modules/loans/types/loan.types.js';
import type { NewRiskAssessment, RiskAssessment, RiskAssessmentRepository } from '../../src/modules/risk/types/risk.types.js';
import type { Page, PageRequest } from '../../src/shared/pagination.js';
import type { Repositories } from '../../src/container.js';
import type {
  NewRefreshToken,
  RefreshTokenRecord,
  RefreshTokenRepository,
} from '../../src/modules/auth/types/auth.types.js';
import type {
  CredentialRecord,
  CredentialRepository,
  NewCredential,
} from '../../src/modules/identity/types/identity.types.js';
import type { NewUser, User, UserRepository } from '../../src/modules/users/types/user.types.js';
import { DuplicateKeyError } from '../../src/shared/errors.js';
import type {
  LoanBlockchainRecord,
  LoanBlockchainRepository,
  Section,
  SectionValue,
} from '../../src/modules/blockchain/types/blockchain.types.js';

/**
 * In-memory repositories used ONLY by unit/API tests so they run without MongoDB.
 * They mirror the semantics of the Mongo repositories but do not test them.
 */
export class MemoryUserRepository implements UserRepository {
  readonly rows = new Map<string, User>();

  async create(data: NewUser): Promise<User> {
    const email = data.email.toLowerCase();
    if ([...this.rows.values()].some((u) => u.email === email)) throw new DuplicateKeyError('email');
    if (data.mobile && [...this.rows.values()].some((u) => u.mobile === data.mobile)) throw new DuplicateKeyError('mobile');
    const now = new Date();
    const user: User = {
      id: new Types.ObjectId().toHexString(),
      ...data,
      email,
      mobile: data.mobile ?? null,
      dateOfBirth: data.dateOfBirth ?? null,
      consents: data.consents ?? null,
      status: 'ACTIVE',
      failedLoginAttempts: 0,
      lockUntil: null,
      passwordChangedAt: now,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(user.id, user);
    return { ...user };
  }
  async findById(id: string) {
    const u = this.rows.get(id);
    return u ? { ...u } : null;
  }
  async findManyByIds(ids: string[]) {
    return ids.map((i) => this.rows.get(i)).filter((u): u is User => !!u).map((u) => ({ ...u }));
  }
  async deleteById(id: string) {
    this.rows.delete(id);
  }
  async findByEmail(email: string) {
    const u = [...this.rows.values()].find((x) => x.email === email.toLowerCase());
    return u ? { ...u } : null;
  }
  async recordFailedLogin(id: string, maxAttempts: number, lockMs: number) {
    const u = this.rows.get(id);
    if (!u) return;
    u.failedLoginAttempts += 1;
    if (u.failedLoginAttempts >= maxAttempts) {
      u.lockUntil = new Date(Date.now() + lockMs);
      u.failedLoginAttempts = 0;
    }
  }
  async recordSuccessfulLogin(id: string) {
    const u = this.rows.get(id);
    if (u) Object.assign(u, { failedLoginAttempts: 0, lockUntil: null, lastLoginAt: new Date() });
  }
  async updatePassword(id: string, passwordHash: string) {
    const u = this.rows.get(id);
    if (u) Object.assign(u, { passwordHash, passwordChangedAt: new Date(), failedLoginAttempts: 0, lockUntil: null });
  }
}

export class MemoryRefreshTokenRepository implements RefreshTokenRepository {
  readonly rows = new Map<string, RefreshTokenRecord>();
  async create(d: NewRefreshToken) {
    this.rows.set(d.jti, { ...d, revokedAt: null, replacedBy: null });
  }
  async findByJti(jti: string) {
    const r = this.rows.get(jti);
    return r ? { ...r } : null;
  }
  async revokeIfActive(jti: string, replacedBy: string | null) {
    const r = this.rows.get(jti);
    if (!r || r.revokedAt) return false;
    r.revokedAt = new Date();
    r.replacedBy = replacedBy;
    return true;
  }
  async revokeFamily(familyId: string) {
    for (const r of this.rows.values()) if (r.familyId === familyId && !r.revokedAt) r.revokedAt = new Date();
  }
  async revokeAllForUser(userId: string) {
    for (const r of this.rows.values()) if (r.userId === userId && !r.revokedAt) r.revokedAt = new Date();
  }
}

export class MemoryCredentialRepository implements CredentialRepository {
  readonly rows = new Map<string, CredentialRecord>();
  async create(d: NewCredential) {
    const rec: CredentialRecord = { ...d, status: 'ACTIVE', revokedAt: null, revocationReason: null };
    this.rows.set(d.credentialId, rec);
    return { ...rec };
  }
  async findByCredentialId(id: string) {
    const r = this.rows.get(id);
    return r ? { ...r } : null;
  }
  async findLatestBySubject(subject: string) {
    const list = [...this.rows.values()]
      .filter((r) => r.subject === subject)
      .sort((a, b) => b.issuedAt.getTime() - a.issuedAt.getTime());
    return list[0] ? { ...list[0] } : null;
  }
  async revoke(id: string, reason: string) {
    const r = this.rows.get(id);
    if (!r) return null;
    Object.assign(r, { status: 'REVOKED', revokedAt: new Date(), revocationReason: reason });
    return { ...r };
  }
}

export class MemoryBorrowerProfileRepository implements BorrowerProfileRepository {
  readonly rows = new Map<string, BorrowerProfile>();
  async findByUserId(userId: string) {
    const p = this.rows.get(userId);
    return p ? { ...p } : null;
  }
  /** Set to make the next create() fail (tests compensating cleanup in registration). */
  failNextCreate = false;
  async create(userId: string, data: BorrowerProfileInput) {
    if (this.failNextCreate) {
      this.failNextCreate = false;
      throw new Error('simulated profile write failure');
    }
    if (this.rows.has(userId)) throw new DuplicateKeyError('userId');
    const now = new Date();
    const profile: BorrowerProfile = {
      id: new Types.ObjectId().toHexString(),
      userId,
      yearsOperating: null,
      pan: null,
      gstin: null,
      udyamRegistrationNumber: null,
      addressLine1: null,
      addressLine2: null,
      city: null,
      state: null,
      postalCode: null,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(userId, profile);
    return { ...profile };
  }
  async findManyByUserIds(userIds: string[]) {
    return userIds.map((i) => this.rows.get(i)).filter((p): p is BorrowerProfile => !!p).map((p) => ({ ...p }));
  }
  async update(userId: string, patch: Partial<BorrowerBusinessDetails>) {
    const p = this.rows.get(userId);
    if (!p) return null;
    Object.assign(p, patch, { updatedAt: new Date() });
    return { ...p };
  }
  async deleteByUserId(userId: string) {
    this.rows.delete(userId);
  }
}

export class MemoryLenderProfileRepository implements LenderProfileRepository {
  readonly rows = new Map<string, LenderProfile>();
  async create(userId: string, data: { institutionName: string }) {
    if (this.rows.has(userId)) throw new DuplicateKeyError('userId');
    const now = new Date();
    const p: LenderProfile = { id: new Types.ObjectId().toHexString(), userId, ...data, createdAt: now, updatedAt: now };
    this.rows.set(userId, p);
    return { ...p };
  }
  async findByUserId(userId: string) {
    const p = this.rows.get(userId);
    return p ? { ...p } : null;
  }
  async deleteByUserId(userId: string) {
    this.rows.delete(userId);
  }
}

export class MemoryLoanDecisionRepository implements LoanDecisionRepository {
  readonly rows = new Map<string, LoanDecision>();
  async create(data: NewLoanDecision) {
    if ([...this.rows.values()].some((d) => d.loanId === data.loanId)) throw new DuplicateKeyError('loanId');
    const d: LoanDecision = { id: new Types.ObjectId().toHexString(), ...data };
    this.rows.set(d.id, d);
    return { ...d };
  }
  async findByLoanId(loanId: string) {
    const d = [...this.rows.values()].find((x) => x.loanId === loanId);
    return d ? { ...d } : null;
  }
  async deleteById(id: string) {
    this.rows.delete(id);
  }
}

export class MemoryLoanProductRepository implements LoanProductRepository {
  readonly rows = new Map<string, LoanProduct>();
  async create(data: LoanProductFields) {
    if ([...this.rows.values()].some((p) => p.productId === data.productId)) throw new DuplicateKeyError('productId');
    const now = new Date();
    const p: LoanProduct = { id: new Types.ObjectId().toHexString(), ...data, createdAt: now, updatedAt: now };
    this.rows.set(p.id, p);
    return { ...p };
  }
  async findByProductId(productId: string) {
    const p = [...this.rows.values()].find((x) => x.productId === productId.toUpperCase());
    return p ? { ...p } : null;
  }
  async findManyByIds(ids: string[]) {
    return ids.map((i) => this.rows.get(i)).filter((p): p is LoanProduct => !!p).map((p) => ({ ...p }));
  }
  async list(filter: { status?: ProductStatus }, page: PageRequest): Promise<Page<LoanProduct>> {
    const all = [...this.rows.values()]
      .filter((p) => !filter.status || p.status === filter.status)
      .sort((a, b) => a.productId.localeCompare(b.productId));
    return { items: all.slice((page.page - 1) * page.limit, page.page * page.limit).map((p) => ({ ...p })), total: all.length };
  }
  async update(productId: string, patch: LoanProductPatch) {
    const p = [...this.rows.values()].find((x) => x.productId === productId.toUpperCase());
    if (!p) return null;
    Object.assign(p, patch, { updatedAt: new Date() });
    return { ...p };
  }
}

export class MemoryLoanRepository implements LoanRepository {
  readonly rows = new Map<string, LoanApplication>();
  private tick = 0;

  async create(data: NewLoanApplication) {
    if ([...this.rows.values()].some((l) => l.loanNumber === data.loanNumber)) throw new DuplicateKeyError('loanNumber');
    // Strictly increasing timestamps keep date-based sorting deterministic in tests.
    const now = new Date(Date.now() + this.tick++);
    const loan: LoanApplication = {
      id: new Types.ObjectId().toHexString(),
      ...data,
      applicationDate: now,
      financialSnapshot: data.financialSnapshot ?? null,
      assessmentStatus: 'PENDING',
      assessmentMessage: null,
      assessmentUpdatedAt: null,
      riskAssessmentId: null,
      assignedLenderId: null,
      decisionId: null,
      decision: null,
      approvedAmount: null,
      version: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.rows.set(loan.id, loan);
    return { ...loan };
  }
  async findById(id: string) {
    const l = this.rows.get(id);
    return l ? { ...l } : null;
  }
  private matches(l: LoanApplication, f: LoanFilter) {
    if (f.borrowerId && l.borrowerId !== f.borrowerId) return false;
    if (f.loanProductId && l.loanProductId !== f.loanProductId) return false;
    if (f.statuses?.length && !f.statuses.includes(l.status)) return false;
    if (f.from && l.applicationDate < f.from) return false;
    if (f.to && l.applicationDate > f.to) return false;
    if (f.lenderScope) {
      const ok = l.assignedLenderId ? l.assignedLenderId === f.lenderScope : LENDER_OPEN_STATUSES.includes(l.status);
      if (!ok) return false;
    }
    return true;
  }
  async list(filter: LoanFilter, sort: LoanSort, page: PageRequest): Promise<Page<LoanApplication>> {
    const dir = sort.order === 'asc' ? 1 : -1;
    const all = [...this.rows.values()].filter((l) => this.matches(l, filter)).sort((a, b) => {
      const av = a[sort.field] as Date | number | string;
      const bv = b[sort.field] as Date | number | string;
      const c = av < bv ? -1 : av > bv ? 1 : a.id.localeCompare(b.id);
      return c * dir;
    });
    return { items: all.slice((page.page - 1) * page.limit, page.page * page.limit).map((l) => ({ ...l })), total: all.length };
  }
  async summarize(filter: LoanFilter): Promise<LoanSummary> {
    const summary: LoanSummary = { total: 0, totalRequestedAmount: 0, byStatus: {} };
    for (const l of this.rows.values()) {
      if (!this.matches(l, filter)) continue;
      const g = (summary.byStatus[l.status] ??= { count: 0, requestedAmount: 0 });
      g.count++;
      g.requestedAmount += l.requestedAmount;
      summary.total++;
      summary.totalRequestedAmount += l.requestedAmount;
    }
    return summary;
  }
  async transition(id: string, from: LoanStatus, to: LoanStatus, extras: TransitionExtras = {}, expectedVersion?: number) {
    const l = this.rows.get(id);
    if (!l || l.status !== from) return null;
    if (expectedVersion !== undefined && l.version !== expectedVersion) return null;
    const defined = Object.fromEntries(Object.entries(extras).filter(([, v]) => v !== undefined));
    Object.assign(l, { status: to, version: l.version + 1, updatedAt: new Date() }, defined);
    if (extras.assessmentStatus) l.assessmentUpdatedAt = new Date();
    return { ...l };
  }
  async setAssessment(id: string, status: AssessmentStatus, message: string | null) {
    const l = this.rows.get(id);
    if (l) Object.assign(l, { assessmentStatus: status, assessmentMessage: message, assessmentUpdatedAt: new Date() });
  }
  async updateIfVersion(id: string, expectedVersion: number, patch: { purpose?: string }) {
    const l = this.rows.get(id);
    if (!l || l.version !== expectedVersion) return null;
    Object.assign(l, patch, { version: l.version + 1, updatedAt: new Date() });
    return { ...l };
  }
}

export class MemoryRiskAssessmentRepository implements RiskAssessmentRepository {
  readonly rows = new Map<string, RiskAssessment>();
  async create(data: NewRiskAssessment) {
    const rec: RiskAssessment = { id: new Types.ObjectId().toHexString(), ...data };
    this.rows.set(rec.id, rec);
    return { ...rec };
  }
  async findLatestByLoanId(loanId: string) {
    const list = [...this.rows.values()].filter((r) => r.loanId === loanId);
    list.sort((a, b) => b.assessedAt.getTime() - a.assessedAt.getTime());
    return list[0] ? { ...list[0] } : null;
  }
  async findLatestByLoanIds(loanIds: string[]) {
    const out = new Map<string, RiskAssessment>();
    for (const id of loanIds) {
      const r = await this.findLatestByLoanId(id);
      if (r) out.set(id, r);
    }
    return out;
  }
  async deleteById(id: string) {
    this.rows.delete(id);
  }
}

export class MemoryLoanBlockchainRepository implements LoanBlockchainRepository {
  readonly rows = new Map<string, LoanBlockchainRecord>();
  private copy = (r: LoanBlockchainRecord): LoanBlockchainRecord => structuredClone(r);
  async findByLoanId(loanId: string) {
    const r = this.rows.get(loanId);
    return r ? this.copy(r) : null;
  }
  async findManyByLoanIds(loanIds: string[]) {
    const out = new Map<string, LoanBlockchainRecord>();
    for (const id of loanIds) {
      const r = this.rows.get(id);
      if (r) out.set(id, this.copy(r));
    }
    return out;
  }
  async ensure(loanId: string, base: Pick<LoanBlockchainRecord, 'loanReference' | 'chainId' | 'contractAddress'>) {
    if (!this.rows.has(loanId)) {
      const now = new Date();
      this.rows.set(loanId, {
        id: new Types.ObjectId().toHexString(),
        loanId,
        ...base,
        application: null,
        decision: null,
        createdAt: now,
        updatedAt: now,
      });
    }
    return this.copy(this.rows.get(loanId)!);
  }
  async claim<S extends Section>(loanId: string, section: S, expected: string | null, value: SectionValue<S>) {
    const r = this.rows.get(loanId);
    if (!r || (r[section]?.operationId ?? null) !== expected) return null;
    (r as unknown as Record<string, unknown>)[section] = structuredClone(value);
    r.updatedAt = new Date();
    return this.copy(r);
  }
  async update<S extends Section>(loanId: string, section: S, operationId: string, patch: Partial<SectionValue<S>>) {
    const r = this.rows.get(loanId);
    const op = r?.[section];
    if (!r || !op || op.operationId !== operationId) return null;
    const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    Object.assign(op, structuredClone(defined), { updatedAt: new Date() });
    return this.copy(r);
  }
}

export function createMemoryRepositories() {
  const repos = {
    users: new MemoryUserRepository(),
    refreshTokens: new MemoryRefreshTokenRepository(),
    credentials: new MemoryCredentialRepository(),
    borrowerProfiles: new MemoryBorrowerProfileRepository(),
    loanProducts: new MemoryLoanProductRepository(),
    loans: new MemoryLoanRepository(),
    riskAssessments: new MemoryRiskAssessmentRepository(),
    lenderProfiles: new MemoryLenderProfileRepository(),
    loanDecisions: new MemoryLoanDecisionRepository(),
    loanBlockchainRecords: new MemoryLoanBlockchainRepository(),
  };
  return repos satisfies Repositories;
}

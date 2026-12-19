import { AppError, DuplicateKeyError } from '../../../shared/errors.js';
import { buildPageMeta, type PageRequest } from '../../../shared/pagination.js';
import type { BorrowerProfileRepository } from '../../borrowers/types/borrower.types.js';
import type { LoanProduct, LoanProductRepository } from '../../loanProducts/types/loanProduct.types.js';
import type { Role } from '../../users/types/user.types.js';
import {
  ACTIVE_STATUSES,
  cibilFrom,
  type AssessmentStatus,
  PENDING_STATUSES,
  isVisibleToLender,
  toLoanDto,
  type LoanApplication,
  type LoanDto,
  type LoanFilter,
  type LoanRepository,
  type LoanSort,
  type LoanStatus,
  type LoanSummary,
  type TransitionExtras,
} from '../types/loan.types.js';
import { assertTransition } from '../types/loanStateMachine.js';
import type { CreateLoanBody, ListLoansQuery } from '../validation/loan.validation.js';
import { generateLoanNumber } from './loanNumber.js';

export interface Actor {
  userId: string;
  role: Role;
}

export interface LoanServiceDeps {
  loans: LoanRepository;
  products: LoanProductRepository;
  profiles: BorrowerProfileRepository;
  generateLoanNumber?: () => string;
}

const MAX_NUMBER_ATTEMPTS = 5;

export function createLoanService(deps: LoanServiceDeps) {
  const { loans, products, profiles } = deps;
  const nextLoanNumber = deps.generateLoanNumber ?? generateLoanNumber;

  async function toDtos(items: LoanApplication[]): Promise<LoanDto[]> {
    const ids = [...new Set(items.map((l) => l.loanProductId))];
    const byId = new Map<string, LoanProduct>((await products.findManyByIds(ids)).map((p) => [p.id, p]));
    return items.map((l) => toLoanDto(l, byId.get(l.loanProductId) ?? null));
  }

  /** Role-based scope for list queries. */
  function scopeFor(actor: Actor): LoanFilter {
    switch (actor.role) {
      case 'BORROWER':
        return { borrowerId: actor.userId };
      case 'LENDER':
        return { lenderScope: actor.userId };
      default:
        return {}; // ADMIN and AUDITOR: platform-wide, read-only through the HTTP API
    }
  }

  function canView(actor: Actor, loan: LoanApplication): boolean {
    switch (actor.role) {
      case 'BORROWER':
        return loan.borrowerId === actor.userId;
      case 'LENDER':
        return isVisibleToLender(loan, actor.userId);
      default:
        return true;
    }
  }

  return {
    async submit(borrowerId: string, input: CreateLoanBody): Promise<LoanDto> {
      const profile = await profiles.findByUserId(borrowerId);
      if (!profile) {
        throw new AppError(422, 'PROFILE_REQUIRED', 'Create your borrower profile before applying for a loan');
      }
      // Profiles created before the business-profile schema lack the financial fields.
      if (
        [profile.monthlyRevenue, profile.monthlyBusinessExpenses, profile.existingMonthlyEmi].some(
          (v) => typeof v !== 'number',
        )
      ) {
        throw new AppError(
          422,
          'PROFILE_INCOMPLETE',
          'Add monthlyRevenue, monthlyBusinessExpenses and existingMonthlyEmi to your profile before applying',
        );
      }
      const cashFlow = profile.monthlyRevenue - profile.monthlyBusinessExpenses;
      const product = await products.findByProductId(input.productId);
      if (!product) throw AppError.notFound('Loan product not found');
      if (product.status !== 'ACTIVE') {
        throw new AppError(422, 'PRODUCT_INACTIVE', 'This loan product is not currently available');
      }

      const violations: { field: string; message: string; min: number; max: number }[] = [];
      if (input.requestedAmount < product.minimumAmount || input.requestedAmount > product.maximumAmount) {
        violations.push({
          field: 'requestedAmount',
          message: `must be between ${product.minimumAmount} and ${product.maximumAmount}`,
          min: product.minimumAmount,
          max: product.maximumAmount,
        });
      }
      if (input.tenureMonths < product.minimumTenureMonths || input.tenureMonths > product.maximumTenureMonths) {
        violations.push({
          field: 'tenureMonths',
          message: `must be between ${product.minimumTenureMonths} and ${product.maximumTenureMonths}`,
          min: product.minimumTenureMonths,
          max: product.maximumTenureMonths,
        });
      }
      if (violations.length) {
        throw new AppError(422, 'PRODUCT_RULES_VIOLATED', 'Application does not satisfy the product limits', violations);
      }

      for (let attempt = 1; ; attempt++) {
        try {
          const loan = await loans.create({
            loanNumber: nextLoanNumber(),
            borrowerId,
            loanProductId: product.id,
            requestedAmount: input.requestedAmount,
            purpose: input.purpose,
            tenureMonths: input.tenureMonths,
            status: 'SUBMITTED',
            // Snapshot of the profile at submission time, so later edits do not rewrite history.
            financialSnapshot: {
              monthlyRevenue: profile.monthlyRevenue,
              monthlyBusinessExpenses: profile.monthlyBusinessExpenses,
              existingMonthlyEmi: profile.existingMonthlyEmi,
              estimatedMonthlyCashFlow: cashFlow,
            },
            // ML inputs. monthlyIncome is an estimated business cash flow, not verified income.
            monthlyIncome: cashFlow >= 1 ? cashFlow : null,
            existingMonthlyObligations: profile.existingMonthlyEmi,
            // No repayment records exist yet, and one profile snapshot is not a time series.
            repaymentHistoryScore: null,
            incomeStability: null,
            cashFlowVariability: null,
            cibil: cibilFrom(input.cibilScore),
          });
          return toLoanDto(loan, product);
        } catch (err) {
          if (err instanceof DuplicateKeyError && attempt < MAX_NUMBER_ATTEMPTS) continue;
          throw err;
        }
      }
    },

    async list(actor: Actor, query: ListLoansQuery) {
      const filter: LoanFilter = scopeFor(actor);
      if (query.status) filter.statuses = [query.status];
      if (query.from) filter.from = new Date(query.from);
      if (query.to) filter.to = new Date(query.to);
      if (query.productId) {
        const product = await products.findByProductId(query.productId);
        if (!product) return { items: [], meta: buildPageMeta(query, 0) };
        filter.loanProductId = product.id;
      }
      const sort: LoanSort = { field: query.sortBy, order: query.order };
      const page: PageRequest = { page: query.page, limit: query.limit };
      const { items, total } = await loans.list(filter, sort, page);
      return { items: await toDtos(items), meta: buildPageMeta(page, total) };
    },

    /** Returns 404 (not 403) when the caller may not see the loan, to avoid revealing it exists. */
    async getForActor(actor: Actor, loanId: string): Promise<LoanDto> {
      const loan = await loans.findById(loanId);
      if (!loan || !canView(actor, loan)) throw AppError.notFound('Loan application not found');
      return (await toDtos([loan]))[0] as LoanDto;
    },

    /**
     * Internal status change used by later milestones (assessment, decisions, repayments).
     * Not exposed over HTTP. Validates the transition, then applies it atomically so a
     * concurrent change cannot be overwritten.
     */
    async changeStatus(
      loanId: string,
      to: LoanStatus,
      opts: { extras?: TransitionExtras; expectedVersion?: number } = {},
    ): Promise<LoanApplication> {
      const current = await loans.findById(loanId);
      if (!current) throw AppError.notFound('Loan application not found');
      assertTransition(current.status, to);
      const updated = await loans.transition(loanId, current.status, to, opts.extras, opts.expectedVersion);
      if (!updated) {
        throw new AppError(
          409,
          'CONCURRENT_MODIFICATION',
          'The loan was modified by another request. Reload and try again.',
        );
      }
      return updated;
    },

    /** Records assessment metadata (no status change). Internal use by the risk service. */
    async setAssessment(loanId: string, status: AssessmentStatus, message: string | null): Promise<void> {
      await loans.setAssessment(loanId, status, message);
    },

    /** Loan without access checks. Internal use only (services that already checked access). */
    async findRaw(loanId: string): Promise<LoanApplication | null> {
      return loans.findById(loanId);
    },

    toDtos,

    async summarize(filter: LoanFilter): Promise<LoanSummary> {
      return loans.summarize(filter);
    },

    async recent(filter: LoanFilter, limit: number): Promise<LoanDto[]> {
      const { items } = await loans.list(
        filter,
        { field: 'applicationDate', order: 'desc' },
        { page: 1, limit },
      );
      return toDtos(items);
    },
  };
}

export type LoanService = ReturnType<typeof createLoanService>;

/** Derived counts shared by both dashboards. */
export function countByGroup(summary: LoanSummary, statuses: readonly LoanStatus[]) {
  return statuses.reduce(
    (acc, s) => ({
      count: acc.count + (summary.byStatus[s]?.count ?? 0),
      amount: acc.amount + (summary.byStatus[s]?.requestedAmount ?? 0),
    }),
    { count: 0, amount: 0 },
  );
}

export const applicationsByStatus = (summary: LoanSummary): Record<string, number> =>
  Object.fromEntries(Object.entries(summary.byStatus).map(([k, v]) => [k, v?.count ?? 0]));

export { ACTIVE_STATUSES, PENDING_STATUSES };

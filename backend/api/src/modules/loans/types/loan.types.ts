import type { Page, PageRequest } from '../../../shared/pagination.js';

export const LOAN_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'ASSESSED',
  'PENDING_LENDER_DECISION',
  'APPROVED',
  'REJECTED',
  'ACTIVE',
  'PARTIALLY_REPAID',
  'FULLY_REPAID',
  'ON_HOLD',
] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

/** Awaiting a lender decision (used by dashboards). */
export const PENDING_STATUSES: readonly LoanStatus[] = ['SUBMITTED', 'ASSESSED', 'PENDING_LENDER_DECISION'];
/** Disbursed and not yet fully repaid. */
export const ACTIVE_STATUSES: readonly LoanStatus[] = ['ACTIVE', 'PARTIALLY_REPAID'];
/** Unassigned applications in these states are visible to every lender. */
export const LENDER_OPEN_STATUSES: readonly LoanStatus[] = PENDING_STATUSES;

export interface LoanApplication {
  id: string;
  loanNumber: string;
  borrowerId: string;
  loanProductId: string;
  requestedAmount: number;
  purpose: string;
  tenureMonths: number;
  applicationDate: Date;
  status: LoanStatus;
  monthlyIncome: number;
  existingMonthlyObligations: number;
  repaymentHistoryScore: number;
  incomeStability: number;
  cashFlowVariability: number;
  riskAssessmentId: string | null;
  assignedLenderId: string | null;
  decisionId: string | null;
  /** Mongoose document version (`__v`), incremented on every change. */
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export type NewLoanApplication = Pick<
  LoanApplication,
  | 'loanNumber'
  | 'borrowerId'
  | 'loanProductId'
  | 'requestedAmount'
  | 'purpose'
  | 'tenureMonths'
  | 'status'
  | 'monthlyIncome'
  | 'existingMonthlyObligations'
  | 'repaymentHistoryScore'
  | 'incomeStability'
  | 'cashFlowVariability'
>;

/** Server-side filter. Built only from validated values, never from raw client input. */
export interface LoanFilter {
  borrowerId?: string;
  /** Restrict to applications a lender may see: assigned to them, or open and unassigned. */
  lenderScope?: string;
  statuses?: LoanStatus[];
  loanProductId?: string;
  from?: Date;
  to?: Date;
}

export const LOAN_SORT_FIELDS = ['applicationDate', 'requestedAmount', 'status', 'loanNumber'] as const;
export type LoanSortField = (typeof LOAN_SORT_FIELDS)[number];

export interface LoanSort {
  field: LoanSortField;
  order: 'asc' | 'desc';
}

export interface LoanSummary {
  total: number;
  totalRequestedAmount: number;
  byStatus: Partial<Record<LoanStatus, { count: number; requestedAmount: number }>>;
}

/** Fields that backend services may set while changing status. */
export interface TransitionExtras {
  riskAssessmentId?: string;
  assignedLenderId?: string;
  decisionId?: string;
}

export interface LoanRepository {
  /** Throws DuplicateKeyError('loanNumber') on collision. */
  create(data: NewLoanApplication): Promise<LoanApplication>;
  findById(id: string): Promise<LoanApplication | null>;
  list(filter: LoanFilter, sort: LoanSort, page: PageRequest): Promise<Page<LoanApplication>>;
  summarize(filter: LoanFilter): Promise<LoanSummary>;
  /**
   * Atomic compare-and-set: succeeds only if the loan is still in `from`
   * (and, when given, still at `expectedVersion`). Returns null otherwise.
   */
  transition(
    id: string,
    from: LoanStatus,
    to: LoanStatus,
    extras?: TransitionExtras,
    expectedVersion?: number,
  ): Promise<LoanApplication | null>;
  /** Optimistic update of permitted free-form fields. Returns null on version mismatch. */
  updateIfVersion(
    id: string,
    expectedVersion: number,
    patch: Partial<Pick<LoanApplication, 'purpose'>>,
  ): Promise<LoanApplication | null>;
}

/** Same rule as the Mongo query in the repository; used for per-document checks. */
export function isVisibleToLender(loan: LoanApplication, lenderId: string): boolean {
  if (loan.assignedLenderId) return loan.assignedLenderId === lenderId;
  return LENDER_OPEN_STATUSES.includes(loan.status);
}

export interface LoanDto {
  id: string;
  loanNumber: string;
  borrowerId: string;
  product: { id: string; productId: string; name: string } | null;
  requestedAmount: number;
  purpose: string;
  tenureMonths: number;
  applicationDate: string;
  status: LoanStatus;
  monthlyIncome: number;
  existingMonthlyObligations: number;
  repaymentHistoryScore: number;
  incomeStability: number;
  cashFlowVariability: number;
  riskAssessmentId: string | null;
  assignedLenderId: string | null;
  decisionId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export const toLoanDto = (
  l: LoanApplication,
  product: { id: string; productId: string; name: string } | null,
): LoanDto => ({
  id: l.id,
  loanNumber: l.loanNumber,
  borrowerId: l.borrowerId,
  product: product ? { id: product.id, productId: product.productId, name: product.name } : null,
  requestedAmount: l.requestedAmount,
  purpose: l.purpose,
  tenureMonths: l.tenureMonths,
  applicationDate: l.applicationDate.toISOString(),
  status: l.status,
  monthlyIncome: l.monthlyIncome,
  existingMonthlyObligations: l.existingMonthlyObligations,
  repaymentHistoryScore: l.repaymentHistoryScore,
  incomeStability: l.incomeStability,
  cashFlowVariability: l.cashFlowVariability,
  riskAssessmentId: l.riskAssessmentId,
  assignedLenderId: l.assignedLenderId,
  decisionId: l.decisionId,
  version: l.version,
  createdAt: l.createdAt.toISOString(),
  updatedAt: l.updatedAt.toISOString(),
});

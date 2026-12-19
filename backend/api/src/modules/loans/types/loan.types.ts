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

export const ASSESSMENT_STATUSES = ['PENDING', 'COMPLETED', 'NEEDS_REVIEW', 'FAILED'] as const;
/**
 * PENDING: not assessed yet. COMPLETED: ML result stored. NEEDS_REVIEW: the model cannot
 * safely score this application (missing or out-of-range inputs); a lender reviews it manually.
 * FAILED: the ML call failed (e.g. service down); the application is kept and can be retried.
 */
export type AssessmentStatus = (typeof ASSESSMENT_STATUSES)[number];

export const DECISIONS = ['APPROVE', 'REJECT'] as const;
export type Decision = (typeof DECISIONS)[number];

/** Borrower-provided, never verified by this backend, and not an ML feature. */
export interface CibilSnapshot {
  score: number | null;
  source: 'BORROWER_PROVIDED' | 'NOT_PROVIDED';
  verificationStatus: 'UNVERIFIED' | 'NOT_PROVIDED';
}

export const cibilFrom = (score: number | null | undefined): CibilSnapshot =>
  typeof score === 'number'
    ? { score, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' }
    : { score: null, source: 'NOT_PROVIDED', verificationStatus: 'NOT_PROVIDED' };

/** Copy of the borrower's profile figures at submission, so later edits do not rewrite history. */
export interface FinancialSnapshot {
  monthlyRevenue: number;
  monthlyBusinessExpenses: number;
  existingMonthlyEmi: number;
  /** monthlyRevenue - monthlyBusinessExpenses (may be zero or negative). */
  estimatedMonthlyCashFlow: number;
}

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
  /** ML input: estimated business cash flow (null when not positive). Not verified income. */
  monthlyIncome: number | null;
  /** ML input: existing monthly EMI from the profile snapshot. */
  existingMonthlyObligations: number;
  /** Only ever derived from backend repayment records; null when none exist. */
  repaymentHistoryScore: number | null;
  incomeStability: number | null;
  cashFlowVariability: number | null;
  financialSnapshot: FinancialSnapshot | null;
  cibil: CibilSnapshot;
  assessmentStatus: AssessmentStatus;
  assessmentMessage: string | null;
  assessmentUpdatedAt: Date | null;
  riskAssessmentId: string | null;
  assignedLenderId: string | null;
  decisionId: string | null;
  decision: Decision | null;
  approvedAmount: number | null;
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
  | 'financialSnapshot'
  | 'cibil'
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
  decision?: Decision;
  approvedAmount?: number | null;
  assessmentStatus?: AssessmentStatus;
  assessmentMessage?: string | null;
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
  /**
   * Records the assessment outcome without changing the workflow status or version
   * (assessment metadata, not a state transition).
   */
  setAssessment(id: string, status: AssessmentStatus, message: string | null): Promise<void>;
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
  monthlyIncome: number | null;
  existingMonthlyObligations: number;
  repaymentHistoryScore: number | null;
  incomeStability: number | null;
  cashFlowVariability: number | null;
  financialSnapshot: FinancialSnapshot | null;
  cibil: CibilSnapshot;
  assessmentStatus: AssessmentStatus;
  assessmentMessage: string | null;
  assessmentUpdatedAt: string | null;
  riskAssessmentId: string | null;
  assignedLenderId: string | null;
  decisionId: string | null;
  decision: Decision | null;
  approvedAmount: number | null;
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
  financialSnapshot: l.financialSnapshot,
  cibil: l.cibil,
  assessmentStatus: l.assessmentStatus,
  assessmentMessage: l.assessmentMessage,
  assessmentUpdatedAt: l.assessmentUpdatedAt ? l.assessmentUpdatedAt.toISOString() : null,
  riskAssessmentId: l.riskAssessmentId,
  assignedLenderId: l.assignedLenderId,
  decisionId: l.decisionId,
  decision: l.decision,
  approvedAmount: l.approvedAmount,
  version: l.version,
  createdAt: l.createdAt.toISOString(),
  updatedAt: l.updatedAt.toISOString(),
});

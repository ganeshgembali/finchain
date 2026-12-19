import type { BlockchainService } from '../../../integrations/blockchain/blockchain.service.js';
import { buildPageMeta } from '../../../shared/pagination.js';
import { maskPan, type BorrowerProfileRepository } from '../../borrowers/types/borrower.types.js';
import type { Actor, LoanService } from '../../loans/service/loan.service.js';
import {
  PENDING_STATUSES,
  applicationsByStatus,
  countByGroup,
} from '../../loans/service/loan.service.js';
import type { LoanDto, LoanFilter } from '../../loans/types/loan.types.js';
import type { ListLoansQuery } from '../../loans/validation/loan.validation.js';
import { toRiskDto, type RiskAssessmentRepository } from '../../risk/types/risk.types.js';
import type { UserRepository } from '../../users/types/user.types.js';

const RECENT_LIMIT = 10;

export interface LenderServiceDeps {
  loans: LoanService;
  users: UserRepository;
  profiles: BorrowerProfileRepository;
  risk: RiskAssessmentRepository;
  blockchain: Pick<BlockchainService, 'getStatuses'>;
}

/** Lenders see the shared queue (see LoanService); admins see every application. */
const scopeFor = (actor: Actor): LoanFilter => (actor.role === 'ADMIN' ? {} : { lenderScope: actor.userId });

export function createLenderService({ loans, users, profiles, risk, blockchain }: LenderServiceDeps) {
  /**
   * Adds what a lender needs to review an application. PAN is masked; no passwords,
   * tokens or contact details are included.
   */
  async function withReview(items: LoanDto[]) {
    const borrowerIds = [...new Set(items.map((l) => l.borrowerId))];
    const [userRows, profileRows, risks, chain] = await Promise.all([
      users.findManyByIds(borrowerIds),
      profiles.findManyByUserIds(borrowerIds),
      risk.findLatestByLoanIds(items.map((l) => l.id)),
      // Stored status only: listing never sends or reads transactions.
      blockchain.getStatuses(
        items.map((l) => l.id),
        new Set(items.filter((l) => l.decisionId).map((l) => l.id)),
      ),
    ]);
    const userById = new Map(userRows.map((u) => [u.id, u]));
    const profileByUser = new Map(profileRows.map((p) => [p.userId, p]));

    return items.map((loan) => {
      const user = userById.get(loan.borrowerId);
      const profile = profileByUser.get(loan.borrowerId);
      const r = risks.get(loan.id);
      const rd = r ? toRiskDto(r) : null;
      return {
        ...loan,
        review: {
          borrower: {
            name: user?.name ?? null,
            businessName: profile?.businessName ?? null,
            businessType: profile?.businessType ?? null,
            yearsOperating: profile?.yearsOperating ?? null,
            city: profile?.city ?? null,
            state: profile?.state ?? null,
            panMasked: maskPan(profile?.pan ?? null),
          },
          // Financial figures as they were when the application was submitted.
          financials: loan.financialSnapshot,
          cibil: loan.cibil,
          assessment: { status: loan.assessmentStatus, message: loan.assessmentMessage },
          risk: rd
            ? {
                id: rd.id,
                defaultProbability: rd.defaultProbability,
                riskCategory: rd.riskCategory,
                thresholds: rd.thresholds,
                modelVersion: rd.modelVersion,
                modelType: rd.modelType,
                topFactors: rd.explanation.topFactors,
                summary: rd.explanation.summary,
                imputedFeatures: rd.imputedFeatures,
                dataQualityWarnings: rd.dataQualityWarnings,
                inputWarnings: rd.inputWarnings,
                assessedAt: rd.assessedAt,
              }
            : null,
          recommendation: rd?.recommendation ?? null,
        },
        blockchain: chain.get(loan.id) ?? null,
      };
    });
  }

  return {
    /** Applications a lender may review (assigned to them, or open and unassigned). */
    async applications(actor: Actor, query: ListLoansQuery) {
      const result = await loans.list(actor.role === 'ADMIN' ? actor : { userId: actor.userId, role: 'LENDER' }, query);
      return { items: await withReview(result.items), meta: buildPageMeta(query, result.meta.total) };
    },

    async dashboard(actor: Actor) {
      const filter = scopeFor(actor);
      const [summary, recentSubmissions] = await Promise.all([
        loans.summarize(filter),
        loans.recent(filter, RECENT_LIMIT),
      ]);
      const pending = countByGroup(summary, PENDING_STATUSES);
      return {
        pendingApplications: pending.count,
        totalApplications: summary.total,
        applicationsByStatus: applicationsByStatus(summary),
        recentSubmissions,
        requestedAmount: {
          total: summary.totalRequestedAmount,
          pending: pending.amount,
          averagePerApplication: summary.total ? Math.round(summary.totalRequestedAmount / summary.total) : 0,
        },
      };
    },
  };
}

export type LenderService = ReturnType<typeof createLenderService>;

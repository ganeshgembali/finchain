import type { LoanService } from '../../loans/service/loan.service.js';
import { ACTIVE_STATUSES, PENDING_STATUSES, applicationsByStatus, countByGroup } from '../../loans/service/loan.service.js';
import type { BorrowerProfileRepository } from '../types/borrower.types.js';

const RECENT_LIMIT = 10;

export function createBorrowerDashboardService(loans: LoanService, profiles: BorrowerProfileRepository) {
  return {
    async get(borrowerId: string) {
      const filter = { borrowerId };
      const [summary, recentApplications, profile] = await Promise.all([
        loans.summarize(filter),
        loans.recent(filter, RECENT_LIMIT),
        profiles.findByUserId(borrowerId),
      ]);
      return {
        profileComplete: profile !== null,
        totalApplications: summary.total,
        pendingApplications: countByGroup(summary, PENDING_STATUSES).count,
        approvedApplications: summary.byStatus.APPROVED?.count ?? 0,
        rejectedApplications: summary.byStatus.REJECTED?.count ?? 0,
        activeLoans: countByGroup(summary, ACTIVE_STATUSES).count,
        totalRequestedAmount: summary.totalRequestedAmount,
        applicationsByStatus: applicationsByStatus(summary),
        recentApplications,
      };
    },
  };
}

export type BorrowerDashboardService = ReturnType<typeof createBorrowerDashboardService>;

import { buildPageMeta } from '../../../shared/pagination.js';
import type { LoanService } from '../../loans/service/loan.service.js';
import {
  PENDING_STATUSES,
  applicationsByStatus,
  countByGroup,
} from '../../loans/service/loan.service.js';
import type { ListLoansQuery } from '../../loans/validation/loan.validation.js';

const RECENT_LIMIT = 10;

export function createLenderService(loans: LoanService) {
  return {
    /** Applications a lender may review (assigned to them, or open and unassigned). */
    async applications(lenderId: string, query: ListLoansQuery) {
      const result = await loans.list({ userId: lenderId, role: 'LENDER' }, query);
      return { items: result.items, meta: buildPageMeta(query, result.meta.total) };
    },

    async dashboard(lenderId: string) {
      const filter = { lenderScope: lenderId };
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

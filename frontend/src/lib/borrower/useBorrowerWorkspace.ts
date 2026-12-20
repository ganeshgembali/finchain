"use client";

import { useCallback, useEffect, useState } from "react";
import { getBorrowerDashboard, getBorrowerProfile, getLoans } from "../api/udyamflow";
import type { AuthorizedFetch } from "../api/udyamflow";
import type { AuthUser } from "../auth/client";
import {
  getBorrowerWorkspace,
  getSharedLoanApplications,
  isLocalOnlyLoan,
  mergeLoanRecords,
  saveBorrowerWorkspace,
  saveSharedLoanApplication,
  SHARED_LOAN_APPLICATIONS_EVENT,
  type BorrowerWorkspace,
} from "./workspace";

export function useBorrowerWorkspace(
  user: AuthUser | null,
  isDemoSession: boolean,
  authorizedFetch: AuthorizedFetch,
) {
  const userKey = user?.id || user?.email || "guest";
  const [workspace, setWorkspace] = useState<BorrowerWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    let local = getBorrowerWorkspace(userKey);
    // Migrate applications saved by the earlier borrower-only workspace into the
    // shared local queue so the lender can see existing local submissions too.
    const sharedIds = new Set(getSharedLoanApplications().map((loan) => loan.id));
    for (const loan of local.loans.filter((item) => isLocalOnlyLoan(item) && !sharedIds.has(item.id))) {
      const review = loan.review && typeof loan.review === "object" ? loan.review as Record<string, unknown> : {};
      const existingBorrower = review.borrower && typeof review.borrower === "object" ? review.borrower as Record<string, unknown> : {};
      const existingFinancials = review.financials && typeof review.financials === "object" ? review.financials as Record<string, unknown> : {};
      saveSharedLoanApplication({
        ...loan,
        _localOnly: true,
        borrowerId: loan.borrowerId || local.profile.userId || userKey,
        borrowerOwnerId: userKey,
        borrowerOwnerEmail: user?.email || "",
        borrowerName: user?.name || local.profile.businessName || "Borrower",
        borrowerProfileSnapshot: local.profile,
        submissionResponse: { data: loan, source: "EXISTING_LOCAL_WORKSPACE" },
        review: {
          ...review,
          borrower: {
            ...existingBorrower,
            id: local.profile.userId || userKey,
            name: user?.name || "Borrower",
            email: user?.email || "",
            phone: user?.mobile || existingBorrower.phone,
            businessName: local.profile.businessName,
            businessType: local.profile.businessType,
            yearsOperating: local.profile.yearsOperating,
            city: local.profile.city,
            state: local.profile.state,
            panMasked: local.profile.panMasked,
            gstinMasked: local.profile.gstinMasked,
          },
          financials: {
            ...existingFinancials,
            monthlyRevenue: local.profile.monthlyRevenue,
            monthlyBusinessExpenses: local.profile.monthlyBusinessExpenses,
            existingMonthlyEmi: local.profile.existingMonthlyEmi,
            estimatedMonthlyCashFlow: local.profile.estimatedMonthlyCashFlow,
          },
        },
      });
    }
    local = getBorrowerWorkspace(userKey);
    setWorkspace(local);

    if (!isDemoSession) {
      const [profileResult, loansResult, dashboardResult] = await Promise.allSettled([
        getBorrowerProfile(authorizedFetch),
        getLoans(authorizedFetch, { page: 1, limit: 100, sortBy: "applicationDate", order: "desc" }),
        getBorrowerDashboard(authorizedFetch),
      ]);
      const latest = getBorrowerWorkspace(userKey);
      const dashboard = dashboardResult.status === "fulfilled" ? dashboardResult.value.data : null;
      const dashboardLoans = dashboard && Array.isArray(dashboard.recentApplications) ? dashboard.recentApplications as import("../api/udyamflow").LoanRecord[] : [];
      const profile = profileResult.status === "fulfilled" ? profileResult.value.data : latest.profile;
      const localOnlyLoans = latest.loans.filter(isLocalOnlyLoan);
      const loans = loansResult.status === "fulfilled"
        ? loansResult.value.data.length
          ? mergeLoanRecords(localOnlyLoans, loansResult.value.data)
          : dashboardLoans.length ? mergeLoanRecords(localOnlyLoans, dashboardLoans) : latest.loans
        : dashboardLoans.length ? mergeLoanRecords(localOnlyLoans, dashboardLoans) : latest.loans;
      const next = { ...latest, profile, loans };
      saveBorrowerWorkspace(userKey, next);
      setWorkspace(next);
      setSummary(dashboard);
      const failures = [profileResult, loansResult, dashboardResult].filter((item) => item.status === "rejected");
      if (failures.length === 3) {
        setError("Your saved workspace is available. The latest account details could not be reached.");
      }
    }
    setLoading(false);
  }, [authorizedFetch, isDemoSession, userKey, user?.email, user?.mobile, user?.name]);

  useEffect(() => { void load(); }, [load]);

  // Refresh the borrower view when the lender updates a shared local application,
  // including when the lender and borrower are open in separate tabs.
  useEffect(() => {
    const refreshLocalWorkspace = () => setWorkspace(getBorrowerWorkspace(userKey));
    window.addEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refreshLocalWorkspace);
    window.addEventListener("storage", refreshLocalWorkspace);
    return () => {
      window.removeEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refreshLocalWorkspace);
      window.removeEventListener("storage", refreshLocalWorkspace);
    };
  }, [userKey]);

  const update = useCallback((updater: (current: BorrowerWorkspace) => BorrowerWorkspace) => {
    const current = getBorrowerWorkspace(userKey);
    const next = updater(current);
    saveBorrowerWorkspace(userKey, next);
    setWorkspace(next);
    return next;
  }, [userKey]);

  return { workspace, summary, loading, error, load, update, userKey };
}

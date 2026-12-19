"use client";

import { useCallback, useEffect, useState } from "react";
import { getBorrowerDashboard, getBorrowerProfile, getLoans } from "../api/udyamflow";
import type { AuthorizedFetch } from "../api/udyamflow";
import type { AuthUser } from "../auth/client";
import {
  getBorrowerWorkspace,
  saveBorrowerWorkspace,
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
    const local = getBorrowerWorkspace(userKey);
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
      // The API is the source of truth for a real account, including an empty list. If it
      // cannot be reached, show the last backend-loaded loans (never sample or local-only ones).
      const loans = loansResult.status === "fulfilled"
        ? loansResult.value.data
        : dashboardLoans.length ? dashboardLoans : latest.loans;
      const next = { ...latest, profile, loans };
      saveBorrowerWorkspace(userKey, next);
      setWorkspace(next);
      setSummary(dashboard);
      const failures = [profileResult, loansResult, dashboardResult].filter((item) => item.status === "rejected");
      if (failures.length === 3) {
        setError("The UdyamFlow API could not be reached. Showing the applications loaded last time.");
      } else if (loansResult.status === "rejected") {
        const reason = loansResult.reason instanceof Error ? loansResult.reason.message : "Request failed.";
        setError(`Your applications could not be loaded from the server. ${reason}`);
      }
    }
    setLoading(false);
  }, [authorizedFetch, isDemoSession, userKey]);

  useEffect(() => { void load(); }, [load]);

  const update = useCallback((updater: (current: BorrowerWorkspace) => BorrowerWorkspace) => {
    const current = getBorrowerWorkspace(userKey);
    const next = updater(current);
    saveBorrowerWorkspace(userKey, next);
    setWorkspace(next);
    return next;
  }, [userKey]);

  return { workspace, summary, loading, error, load, update, userKey };
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CircleAlert,
  Clock3,
  FileCheck2,
  Files,
  LoaderCircle,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import {
  getLenderApplications,
  getLenderDashboard,
  type LoanRecord,
} from "../../../lib/api/udyamflow";
import { getSharedLoanApplications, mergeLoanRecords, SHARED_LOAN_APPLICATIONS_EVENT } from "../../../lib/borrower/workspace";

const money = (value: number) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(Number.isFinite(value) ? value : 0);
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const metricValue = (value: unknown, formatter = (item: number) => String(item)) =>
  typeof value === "number" && Number.isFinite(value) ? formatter(value) : "—";
const dateLabel = (value?: string) => {
  if (!value) return "Date not supplied";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
};

export default function LenderDashboardPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [dashboard, setDashboard] = useState<Record<string, unknown> | null>(null);
  const [applications, setApplications] = useState<LoanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const localApplications = getSharedLoanApplications();
    const localPending = localApplications.filter((loan) => loan.status === "PENDING_LENDER_DECISION");
    const localStatusCounts = localApplications.reduce<Record<string, number>>((counts, loan) => {
      counts[loan.status] = (counts[loan.status] || 0) + 1;
      return counts;
    }, {});
    const localRequestedTotal = localApplications.reduce((sum, loan) => sum + (Number(loan.requestedAmount) || 0), 0);
    const localSummary = {
      totalApplications: localApplications.length,
      pendingApplications: localPending.length,
      requestedAmount: {
        total: localRequestedTotal,
        averagePerApplication: localApplications.length ? localRequestedTotal / localApplications.length : 0,
      },
      applicationsByStatus: localStatusCounts,
    };

    try {
      if (isDemoSession) {
        setDashboard(localSummary);
        setApplications(localPending.slice(0, 6));
      } else {
        try {
          const [summary, queue] = await Promise.all([
            getLenderDashboard(authorizedFetch),
            getLenderApplications(authorizedFetch, {
              page: 1,
              limit: 6,
              status: "PENDING_LENDER_DECISION",
              sortBy: "applicationDate",
              order: "desc",
            }),
          ]);
          const apiRows = Array.isArray(queue.data) ? queue.data : [];
          const combined = mergeLoanRecords(localPending, apiRows);
          setApplications(combined.slice(0, 6));
          setDashboard(localApplications.length ? localSummary : asRecord(summary.data));
        } catch (cause) {
          if (localApplications.length) {
            setDashboard(localSummary);
            setApplications(localPending.slice(0, 6));
          } else {
            throw cause;
          }
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load lender dashboard.");
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch, isDemoSession]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const refresh = () => { void load(); };
    window.addEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [load]);

  const statusCounts = asRecord(dashboard?.applicationsByStatus);
  const requestedAmount = asRecord(dashboard?.requestedAmount);
  const statuses = useMemo(() => Object.entries(statusCounts)
    .filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1]))
    .sort((a, b) => b[1] - a[1]), [dashboard]);
  const largestStatusCount = Math.max(1, ...statuses.map(([, count]) => count));

  const metrics = [
    { title: "Total applications", value: metricValue(dashboard?.totalApplications), description: "Visible to this lender account", icon: Files },
    { title: "Pending decisions", value: metricValue(dashboard?.pendingApplications), description: "Awaiting your review", icon: Clock3 },
    { title: "Total requested", value: metricValue(requestedAmount.total, money), description: "Across applications in this portfolio", icon: Wallet },
    { title: "Average request", value: metricValue(requestedAmount.averagePerApplication, money), description: "Average requested amount", icon: Activity },
  ];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden border border-[#E5DED2] bg-[#0B162C] px-6 py-7 text-white sm:px-8 sm:py-9">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-12 h-52 w-52 rounded-full border border-[#C59B43]/25" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2"><span className="h-2 w-2 bg-[#D9B86C]" /><p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#E8D5A7]">Institutional workspace</p></div>
            <h1 className="mt-4 font-display text-[30px] font-semibold tracking-[-1.2px] sm:text-[36px]">Good to see you{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.</h1>
            <p className="mt-2 max-w-xl text-[11px] leading-6 text-[#BBC4D2]">Your lender portfolio, review queue, and decision activity — in one place.</p>
          </div>
          <div className="flex flex-wrap gap-2"><Link href="/lender/applications" className="inline-flex h-10 items-center gap-2 bg-[#D7B66B] px-4 text-[10px] font-bold text-[#0B162C] hover:bg-[#E8D5A7]">Review applications <ArrowRight size={13} /></Link><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center gap-2 border border-white/20 px-4 text-[10px] font-semibold text-white hover:bg-white/5 disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh data</button></div>
        </div>
      </section>

      {error && <div role="alert" className="flex items-start gap-2 border border-[#E8C9C3] bg-[#FFF5F2] p-4 text-[11px] leading-5 text-[#9F3028]"><CircleAlert size={14} className="mt-0.5 shrink-0" /><span className="whitespace-pre-line">{error}</span></div>}

      {loading ? (
        <div className="flex items-center gap-3 border border-[#E5DED2] bg-white p-8 text-[11px] text-[#697386]"><LoaderCircle size={16} className="animate-spin text-[#A27C36]" /> Loading portfolio metrics…</div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return <article key={metric.title} className="border border-[#E5DED2] bg-white p-5"><div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-[#697386]">{metric.title}</p><span className="grid h-9 w-9 place-items-center bg-[#F3EFE7] text-[#9A742F]"><Icon size={17} /></span></div><p className="mt-5 font-display text-[25px] font-semibold tracking-[-.8px] text-[#0B162C]">{metric.value}</p><p className="mt-2 text-[9px] text-[#8992A1]">{metric.description}</p></article>;
            })}
          </section>

          <section className="grid gap-5 2xl:grid-cols-[1.25fr_.75fr]">
            <article className="border border-[#E5DED2] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DED2] p-5"><div><p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#9A742F]">Priority queue</p><h2 className="mt-2 text-[14px] font-semibold text-[#0B162C]">Applications awaiting your decision</h2><p className="mt-1 text-[9px] text-[#8992A1]">Borrower submissions saved in this browser</p></div><Link href="/lender/applications" className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B] hover:text-[#0B162C]">Open queue <ArrowUpRight size={13} /></Link></div>
              {applications.length ? <div className="divide-y divide-[#EEEAE3]">{applications.map((loan) => { const review = asRecord(loan.review); const borrower = asRecord(review.borrower); return <Link key={loan.id} href="/lender/applications" className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#FCF9F4] sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-[9px] font-bold text-[#94702B]">{loan.loanNumber || loan.id}</p><p className="mt-1 truncate text-[12px] font-semibold text-[#0B162C]">{String(borrower.businessName || loan.product?.name || "Loan application")}</p><p className="mt-1 truncate text-[9px] text-[#8992A1]">{loan.purpose || "Purpose not supplied"} · {dateLabel(loan.applicationDate)}</p></div><div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end"><p className="text-[12px] font-semibold text-[#0B162C]">{money(loan.requestedAmount)}</p><span className="text-[9px] font-semibold text-[#94702B]">{String(loan.assessmentStatus || "ASSESSMENT STATUS UNAVAILABLE").replaceAll("_", " ")}</span></div></Link>; })}</div> : <div className="px-5 py-12 text-center"><BadgeCheck size={22} className="mx-auto text-[#94702B]" /><p className="mt-3 text-[12px] font-semibold text-[#0B162C]">No pending applications returned</p><p className="mt-1 text-[10px] text-[#8992A1]">New applications assigned to this lender will appear here.</p></div>}
            </article>

            <article className="border border-[#E5DED2] bg-white p-5">
              <div className="flex items-center justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#9A742F]">Portfolio health</p><h2 className="mt-2 text-[14px] font-semibold text-[#0B162C]">Status distribution</h2></div><Activity size={17} className="text-[#9A742F]" /></div>
              {statuses.length ? <div className="mt-6 space-y-4">{statuses.map(([status, count]) => <div key={status}><div className="mb-2 flex items-center justify-between gap-3"><span className="text-[9px] font-medium text-[#697386]">{status.replaceAll("_", " ")}</span><span className="text-[10px] font-semibold text-[#0B162C]">{count}</span></div><div className="h-2 overflow-hidden bg-[#F1EEE8]"><div className="h-full bg-[#B58C43]" style={{ width: `${Math.max(2, (count / largestStatusCount) * 100)}%` }} /></div></div>)}</div> : <div className="mt-6 border border-dashed border-[#E5DED2] p-6 text-center"><p className="text-[10px] text-[#8992A1]">Status distribution was not included in the dashboard response.</p></div>}
              <div className="mt-6 border-t border-[#EEEAE3] pt-4"><div className="flex items-center justify-between gap-3"><p className="text-[10px] text-[#697386]">Portfolio visibility</p><span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#276447]"><span className="h-1.5 w-1.5 rounded-full bg-[#4E9A6B]" /> Browser-local</span></div><p className="mt-2 text-[9px] leading-5 text-[#8992A1]">Metrics summarize the applications available in this browser. Local submissions remain available even when the backend is offline.</p></div>
            </article>
          </section>

          <section className="grid gap-3 md:grid-cols-3">
            <Link href="/lender/applications" className="group flex items-center justify-between border border-[#E5DED2] bg-white p-4 hover:border-[#C59B43]"><div><p className="text-[11px] font-semibold text-[#0B162C]">Review applications</p><p className="mt-1 text-[9px] text-[#8992A1]">Inspect financials and risk analysis</p></div><ArrowRight size={15} className="text-[#94702B] transition group-hover:translate-x-1" /></Link>
            <div className="flex items-center justify-between border border-[#E5DED2] bg-white p-4"><div><p className="text-[11px] font-semibold text-[#0B162C]">Disbursements</p><p className="mt-1 text-[9px] text-[#8992A1]">Not exposed by current API contract</p></div><Clock3 size={16} className="text-[#8992A1]" /></div>
            <div className="flex items-center justify-between border border-[#E5DED2] bg-white p-4"><div><p className="text-[11px] font-semibold text-[#0B162C]">Repayment monitoring</p><p className="mt-1 text-[9px] text-[#8992A1]">Not exposed by current API contract</p></div><FileCheck2 size={16} className="text-[#8992A1]" /></div>
          </section>
        </>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileSearch,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import {
  decideLoan,
  getLenderApplications,
  type LoanRecord,
} from "../../../lib/api/udyamflow";
import {
  getSharedLoanApplications,
  isSharedLoanApplication,
  SHARED_LOAN_APPLICATIONS_EVENT,
  mergeLoanRecords,
  updateSharedLoanApplication,
} from "../../../lib/borrower/workspace";

const PAGE_SIZE = 25;
const money = (value: number) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
}).format(Number.isFinite(value) ? value : 0);
const dateLabel = (value?: string) => {
  if (!value) return "Date not supplied";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
};
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const textValue = (value: unknown, fallback = "Not supplied") =>
  typeof value === "string" && value.trim() ? value : fallback;
const numberValue = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

type DecisionDraft = { approvedAmount: string; notes: string };
type QueueView = "PENDING" | "ALL" | "DECIDED";

function StatusPill({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const style = normalized.includes("APPROVED")
    ? "border-[#C9DDCF] bg-[#F1F7F2] text-[#276447]"
    : normalized.includes("REJECT")
      ? "border-[#E8C9C3] bg-[#FFF5F2] text-[#9F3028]"
      : normalized.includes("PENDING")
        ? "border-[#E9DFC9] bg-[#FBF7EF] text-[#81632B]"
        : "border-[#E5DED2] bg-[#F7F6F2] text-[#697386]";
  return <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[.06em] ${style}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status.replaceAll("_", " ")}</span>;
}

export default function LenderApplicationsPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [applications, setApplications] = useState<LoanRecord[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DecisionDraft>>({});
  const [loading, setLoading] = useState(true);
  const [busyLoan, setBusyLoan] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<QueueView>("PENDING");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async (requestedPage = 1) => {
    setLoading(true);
    setError("");
    const localApplications = getSharedLoanApplications();
    try {
      let rows: LoanRecord[] = localApplications;
      let apiTotalPages = 1;
      let apiTotalItems = 0;

      // Demo accounts intentionally use the shared local store. For live accounts,
      // combine browser-local submissions with the API queue instead of hiding them.
      if (!isDemoSession) {
        try {
          const result = await getLenderApplications(authorizedFetch, {
            page: requestedPage,
            limit: PAGE_SIZE,
            sortBy: "applicationDate",
            order: "desc",
          });
          const apiRows = Array.isArray(result.data) ? result.data : [];
          rows = mergeLoanRecords(localApplications, apiRows);
          apiTotalPages = result.meta?.totalPages ?? 1;
          apiTotalItems = result.meta?.total ?? apiRows.length;
        } catch (cause) {
          // Keep local applications usable even when the lender API is offline.
          if (localApplications.length === 0) {
            setError(cause instanceof Error ? cause.message : "Unable to load lender applications.");
          }
        }
      }

      rows = rows.sort((a, b) => new Date(b.applicationDate || 0).getTime() - new Date(a.applicationDate || 0).getTime());
      setApplications(rows);
      setPage(requestedPage);
      setTotalItems(Math.max(rows.length, apiTotalItems + localApplications.length));
      setTotalPages(Math.max(1, apiTotalPages, Math.ceil((apiTotalItems + localApplications.length) / PAGE_SIZE), Math.ceil(rows.length / PAGE_SIZE)));
      setDrafts((current) => {
        const next = { ...current };
        for (const loan of rows) {
          if (!next[loan.id]) next[loan.id] = { approvedAmount: String(loan.requestedAmount ?? ""), notes: "" };
        }
        return next;
      });
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch, isDemoSession]);

  useEffect(() => { void load(1); }, [load]);
  useEffect(() => {
    const refresh = () => { void load(1); };
    window.addEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [load]);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applications.filter((loan) => {
      const status = String(loan.status || "").toUpperCase();
      const review = asRecord(loan.review);
      const borrower = asRecord(review.borrower);
      const businessName = String(borrower.businessName || "");
      const matchesView = view === "ALL"
        || (view === "PENDING" && status === "PENDING_LENDER_DECISION")
        || (view === "DECIDED" && (status.includes("APPROVED") || status.includes("REJECT")));
      if (!matchesView) return false;
      if (!query) return true;
      return [loan.loanNumber, loan.id, loan.purpose, loan.product?.name, loan.status, businessName]
        .some((value) => String(value ?? "").toLowerCase().includes(query));
    });
  }, [applications, search, view]);

  const pendingOnPage = applications.filter((loan) => loan.status === "PENDING_LENDER_DECISION").length;
  const submitDecision = async (loan: LoanRecord, decision: "APPROVE" | "REJECT") => {
    const draft = drafts[loan.id] || { approvedAmount: String(loan.requestedAmount), notes: "" };
    const notes = draft.notes.trim();
    if (!notes) {
      setError("Decision notes are required before a decision can be recorded.");
      return;
    }
    const approvedAmount = Number(draft.approvedAmount);
    if (decision === "APPROVE" && (!Number.isSafeInteger(approvedAmount) || approvedAmount <= 0 || approvedAmount > loan.requestedAmount)) {
      setError(`Approved amount must be a positive whole INR amount not exceeding ${money(loan.requestedAmount)}.`);
      return;
    }
    const confirmed = window.confirm(
      decision === "APPROVE"
        ? `Record approval of ${money(approvedAmount)} for ${loan.loanNumber || loan.id}? This records a decision only; it does not disburse funds.`
        : `Reject application ${loan.loanNumber || loan.id}? This action records a lender decision.`,
    );
    if (!confirmed) return;

    setBusyLoan(loan.id);
    setError("");
    setMessage("");
    try {
      if (isSharedLoanApplication(loan)) {
        const updated = updateSharedLoanApplication(loan.id, (current) => {
          const decidedAt = new Date().toISOString();
          const decisionRecord = {
            decision,
            status: decision === "APPROVE" ? "APPROVED" as const : "REJECTED" as const,
            ...(decision === "APPROVE" ? { approvedAmount } : {}),
            notes,
            decidedAt,
            lenderName: user?.name,
            lenderEmail: user?.email,
          };
          const currentReview = current.review && typeof current.review === "object"
            ? current.review as Record<string, unknown>
            : {};
          return {
            ...current,
            status: decisionRecord.status,
            ...(decision === "APPROVE" ? { approvedAmount } : {}),
            decision: decisionRecord,
            review: { ...currentReview, decision: decisionRecord },
            decisionHistory: [decisionRecord, ...((Array.isArray(current.decisionHistory) ? current.decisionHistory : []) as Array<Record<string, unknown>>)],
          };
        });
        if (!updated) throw new Error("This saved application could not be found in local storage. Refresh the queue and try again.");
        setMessage(`The ${decision.toLowerCase()} decision was saved for ${loan.loanNumber || loan.id}. The borrower will see the updated status in their application history.`);
      } else {
        const result = await decideLoan(authorizedFetch, loan.id, {
          decision,
          ...(decision === "APPROVE" ? { approvedAmount } : {}),
          decisionNotes: notes,
        });
        setMessage(`The ${decision.toLowerCase()} decision was recorded for ${loan.loanNumber || loan.id}.${result.message ? ` ${result.message}` : ""}`);
      }
      setExpandedId(null);
      await load(page);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save the lender decision.");
    } finally {
      setBusyLoan(null);
    }
  };

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div>
          <div className="flex items-center gap-2"><span className="h-2 w-2 bg-[#C59B43]" /><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#9A742F]">Lender workspace / credit operations</p></div>
          <h1 className="mt-3 font-display text-[30px] font-semibold tracking-[-1.1px] text-[#0B162C]">Application review</h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-6 text-[#697386]">Review borrower applications and their saved financial details, then accept or reject each request.</p>
        </div>
        <button type="button" onClick={() => void load(page)} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 self-start border border-[#E5DED2] bg-white px-4 text-[10px] font-semibold text-[#0B162C] hover:border-[#C59B43] disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh applications</button>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <article className="border border-[#E5DED2] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-[#8992A1]">Applications on this page</p><p className="mt-2 font-display text-2xl font-semibold text-[#0B162C]">{applications.length}</p><p className="mt-1 text-[9px] text-[#8992A1]">Saved and available applications</p></article>
        <article className="border border-[#E5DED2] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-[#8992A1]">Pending on this page</p><p className="mt-2 font-display text-2xl font-semibold text-[#9A742F]">{pendingOnPage}</p><p className="mt-1 text-[9px] text-[#8992A1]">Awaiting lender decision</p></article>
        <article className="border border-[#E5DED2] bg-white p-4"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-[#8992A1]">Page navigation</p><p className="mt-2 font-display text-2xl font-semibold text-[#0B162C]">{page} <span className="text-base font-medium text-[#8992A1]">/ {totalPages}</span></p><p className="mt-1 text-[9px] text-[#8992A1]">Saved and live records</p></article>
      </section>

      {message && <div role="status" className="flex items-start gap-2 border border-[#C9DDCF] bg-[#F1F7F2] p-3 text-[11px] leading-5 text-[#276447]"><CheckCircle2 size={14} className="mt-0.5 shrink-0" />{message}</div>}
      {error && <div role="alert" className="flex items-start gap-2 border border-[#E8C9C3] bg-[#FFF5F2] p-3 text-[11px] leading-5 text-[#9F3028]"><CircleAlert size={14} className="mt-0.5 shrink-0" /><span className="whitespace-pre-line">{error}</span></div>}

      <section className="border border-[#E5DED2] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#E5DED2] p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-[#0B162C]">Application queue</h2>
            <p className="mt-1 text-[10px] text-[#8992A1]">Includes borrower submissions saved in this browser, alongside records returned by the backend.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {([ ["PENDING", "Pending review"], ["ALL", "All applications"], ["DECIDED", "Decision history"] ] as const).map(([key, label]) => (
              <button key={key} type="button" onClick={() => setView(key)} className={`border px-3 py-2 text-[10px] font-semibold transition ${view === key ? "border-[#0B162C] bg-[#0B162C] text-white" : "border-[#E5DED2] bg-white text-[#697386] hover:border-[#C59B43]"}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-[#EEEAE3] bg-[#FCF9F4] p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-md"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8992A1]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search borrower, application ID, purpose…" className="h-10 w-full border border-[#E5DED2] bg-white pl-9 pr-3 text-[11px] outline-none focus:border-[#C59B43]" /></label>
          <p className="text-[10px] text-[#8992A1]">Showing {filteredApplications.length} result{filteredApplications.length === 1 ? "" : "s"} on this page</p>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 p-10 text-[11px] text-[#697386]"><LoaderCircle size={16} className="animate-spin text-[#A27C36]" /> Loading lender applications…</div>
        ) : filteredApplications.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center border border-[#E5DED2] bg-[#FCF9F4] text-[#9A742F]"><FileSearch size={20} /></span>
            <h3 className="mt-4 text-[14px] font-semibold text-[#0B162C]">{search ? "No matching applications" : view === "PENDING" ? "No applications awaiting a decision" : "No applications in this view"}</h3>
            <p className="mx-auto mt-2 max-w-md text-[11px] leading-5 text-[#8992A1]">{search ? "Try a different borrower name, loan reference, or purpose." : "When a borrower submits an application from this browser, it will appear here for review."}</p>
            {search && <button type="button" onClick={() => setSearch("")} className="mt-4 text-[10px] font-semibold text-[#94702B] underline">Clear search</button>}
          </div>
        ) : (
          <div className="divide-y divide-[#EEEAE3]">
            {filteredApplications.map((loan) => {
              const review = asRecord(loan.review);
              const borrower = asRecord(review.borrower);
              const financials = asRecord(review.financials);
              const risk = Object.keys(asRecord(review.risk)).length ? asRecord(review.risk) : asRecord(loan.risk);
              const recommendation = Object.keys(asRecord(review.recommendation)).length ? asRecord(review.recommendation) : asRecord(risk.recommendation);
              const explanation = asRecord(risk.explanation);
              const cibil = Object.keys(asRecord(review.cibil)).length ? asRecord(review.cibil) : asRecord(loan.cibil);
              const blockchain = asRecord(loan.blockchain);
              const chainApplication = asRecord(blockchain.application);
              const chainDecision = asRecord(blockchain.decision);
              const factors = Array.isArray(risk.topFactors) ? risk.topFactors : Array.isArray(explanation.topFactors) ? explanation.topFactors : [];
              const warnings = Array.isArray(risk.dataQualityWarnings) ? risk.dataQualityWarnings.filter((item): item is string => typeof item === "string") : [];
              const pending = loan.status === "PENDING_LENDER_DECISION";
              const draft = drafts[loan.id] || { approvedAmount: String(loan.requestedAmount), notes: "" };
              const isExpanded = expandedId === loan.id;
              const probability = numberValue(risk.defaultProbability);
              const score = numberValue(cibil.score);
              const cashFlow = numberValue(financials.estimatedMonthlyCashFlow);
              const advisoryAmount = numberValue(recommendation.amount);

              return (
                <article key={loan.id} className="p-4 sm:p-6">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-bold uppercase tracking-[.12em] text-[#94702B]">{loan.loanNumber || loan.id}</span><StatusPill status={String(loan.status || "STATUS_UNAVAILABLE")} /></div>
                      <h3 className="mt-2 text-[15px] font-semibold text-[#0B162C]">{textValue(borrower.businessName, textValue(loan.product?.name, "Business loan application"))}</h3>
                      <p className="mt-1 max-w-3xl text-[11px] leading-5 text-[#697386]">{textValue(loan.purpose, "No purpose description supplied")}</p>
                      <p className="mt-2 text-[9px] text-[#8992A1]">Submitted {dateLabel(loan.applicationDate)} · {loan.tenureMonths || "—"} month tenure · {textValue(loan.product?.name, "Product not supplied")}</p>
                    </div>
                    <div className="flex items-center justify-between gap-4 border border-[#E5DED2] bg-[#FCF9F4] px-4 py-3 xl:min-w-[190px] xl:flex-col xl:items-end xl:border-0 xl:bg-transparent xl:px-0 xl:py-0">
                      <p className="text-[9px] font-semibold uppercase tracking-[.1em] text-[#8992A1]">Requested amount</p>
                      <p className="font-display text-xl font-semibold text-[#0B162C]">{money(loan.requestedAmount)}</p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="border border-[#EEEAE3] p-3"><p className="text-[9px] text-[#8992A1]">Borrower</p><p className="mt-1 text-[11px] font-semibold text-[#0B162C]">{textValue(borrower.name)}</p></div>
                    <div className="border border-[#EEEAE3] p-3"><p className="text-[9px] text-[#8992A1]">Monthly cash flow</p><p className="mt-1 text-[11px] font-semibold text-[#0B162C]">{cashFlow === null ? "Not supplied" : money(cashFlow)}</p></div>
                    <div className="border border-[#EEEAE3] p-3"><p className="text-[9px] text-[#8992A1]">Risk category</p><p className="mt-1 text-[11px] font-semibold text-[#0B162C]">{textValue(risk.riskCategory, textValue(loan.assessmentStatus, "Not assessed"))}</p></div>
                    <div className="border border-[#EEEAE3] p-3"><p className="text-[9px] text-[#8992A1]">Default probability</p><p className="mt-1 text-[11px] font-semibold text-[#0B162C]">{probability === null ? "Not supplied" : `${(probability * 100).toFixed(1)}%`}</p></div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2"><span className="border border-[#E5DED2] px-2.5 py-1.5 text-[9px] text-[#697386]">CIBIL: {score === null ? "Not provided" : `${score} · ${textValue(cibil.verificationStatus, "UNVERIFIED")}`}</span>{recommendation.manualReviewRequired === true && <span className="inline-flex items-center gap-1 border border-[#E9DFC9] bg-[#FBF7EF] px-2.5 py-1.5 text-[9px] font-semibold text-[#81632B]"><AlertTriangle size={11} /> Manual review flagged</span>}</div>
                    <button type="button" onClick={() => setExpandedId(isExpanded ? null : loan.id)} aria-expanded={isExpanded} className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B] hover:text-[#0B162C]">{isExpanded ? "Hide application details" : "View full application"}<ChevronDown size={13} className={`transition-transform ${isExpanded ? "rotate-180" : ""}`} /></button>
                  </div>

                  {isExpanded && (
                    <div className="mt-5 space-y-4 border-t border-[#EEEAE3] pt-5">
                      <div className="grid gap-4 lg:grid-cols-2">
                        <section className="border border-[#E5DED2] p-4">
                          <h4 className="text-[10px] font-bold uppercase tracking-[.12em] text-[#94702B]">Borrower & business snapshot</h4>
                          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-[10px]">
                            <div><dt className="text-[#8992A1]">Legal/business name</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(borrower.businessName)}</dd></div>
                            <div><dt className="text-[#8992A1]">Contact name</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(borrower.name)}</dd></div>
                            <div><dt className="text-[#8992A1]">Business type</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(borrower.businessType)}</dd></div>
                            <div><dt className="text-[#8992A1]">Operating years</dt><dd className="mt-1 font-semibold text-[#344054]">{numberValue(borrower.yearsOperating) ?? "Not supplied"}</dd></div>
                            <div><dt className="text-[#8992A1]">City / state</dt><dd className="mt-1 font-semibold text-[#344054]">{[borrower.city, borrower.state].filter((item) => typeof item === "string" && item).join(", ") || "Not supplied"}</dd></div>
                            <div><dt className="text-[#8992A1]">Email</dt><dd className="mt-1 break-all font-semibold text-[#344054]">{textValue(borrower.email)}</dd></div>
                            <div><dt className="text-[#8992A1]">Phone</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(borrower.phone)}</dd></div>
                            <div><dt className="text-[#8992A1]">Masked PAN</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(borrower.panMasked)}</dd></div>
                            <div><dt className="text-[#8992A1]">Masked GSTIN</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(borrower.gstinMasked)}</dd></div>
                            <div><dt className="text-[#8992A1]">CIBIL source</dt><dd className="mt-1 font-semibold text-[#344054]">{textValue(cibil.source)}</dd></div>
                          </dl>
                          <p className="mt-4 border-l-2 border-[#C59B43] bg-[#FCF9F4] p-3 text-[9px] leading-5 text-[#697386]">CIBIL, when present, is borrower-provided and unverified. It is not part of the current ML feature vector and must not be treated as a bureau-verified score.</p>
                        </section>
                        <section className="border border-[#E5DED2] p-4">
                          <h4 className="text-[10px] font-bold uppercase tracking-[.12em] text-[#94702B]">Financial snapshot</h4>
                          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-[10px]">
                            <div><dt className="text-[#8992A1]">Monthly revenue</dt><dd className="mt-1 font-semibold text-[#344054]">{numberValue(financials.monthlyRevenue) === null ? "Not supplied" : money(numberValue(financials.monthlyRevenue)!)}</dd></div>
                            <div><dt className="text-[#8992A1]">Business expenses</dt><dd className="mt-1 font-semibold text-[#344054]">{numberValue(financials.monthlyBusinessExpenses) === null ? "Not supplied" : money(numberValue(financials.monthlyBusinessExpenses)!)}</dd></div>
                            <div><dt className="text-[#8992A1]">Existing monthly EMI</dt><dd className="mt-1 font-semibold text-[#344054]">{numberValue(financials.existingMonthlyEmi) === null ? "Not supplied" : money(numberValue(financials.existingMonthlyEmi)!)}</dd></div>
                            <div><dt className="text-[#8992A1]">Estimated monthly cash flow</dt><dd className="mt-1 font-semibold text-[#344054]">{cashFlow === null ? "Not supplied" : money(cashFlow)}</dd></div>
                          </dl>
                        </section>
                      </div>

                      <section className="border border-[#E5DED2] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="text-[10px] font-bold uppercase tracking-[.12em] text-[#94702B]">Risk assessment & model explanation</h4><p className="mt-1 text-[9px] text-[#8992A1]">{textValue(risk.modelType, "Model type not supplied")} · {textValue(risk.modelVersion, "Version not supplied")}</p></div><span className="border border-[#E5DED2] px-2.5 py-1.5 text-[9px] text-[#697386]">{textValue(loan.assessmentStatus, "Assessment status unavailable")}</span></div>
                        {typeof risk.summary === "string" && <p className="mt-3 border-l-2 border-[#C59B43] bg-[#FCF9F4] p-3 text-[10px] leading-5 text-[#475467]">{risk.summary}</p>}
                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                          <div className="bg-[#FCF9F4] p-3"><p className="text-[9px] text-[#8992A1]">Default probability</p><p className="mt-1 text-[14px] font-semibold text-[#0B162C]">{probability === null ? "—" : `${(probability * 100).toFixed(1)}%`}</p></div>
                          <div className="bg-[#FCF9F4] p-3"><p className="text-[9px] text-[#8992A1]">Recommended amount</p><p className="mt-1 text-[14px] font-semibold text-[#0B162C]">{advisoryAmount === null ? "Not supplied" : money(advisoryAmount)}</p></div>
                          <div className="bg-[#FCF9F4] p-3"><p className="text-[9px] text-[#8992A1]">Manual review</p><p className="mt-1 text-[14px] font-semibold text-[#0B162C]">{recommendation.manualReviewRequired === true ? "Required" : recommendation.manualReviewRequired === false ? "Not flagged" : "Not supplied"}</p></div>
                        </div>
                        {factors.length > 0 && <div className="mt-4 border-t border-[#EEEAE3] pt-3"><p className="text-[9px] font-bold uppercase tracking-[.1em] text-[#697386]">Top contributing factors</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{factors.slice(0, 6).map((rawFactor, index) => { const factor = asRecord(rawFactor); const direction = String(factor.direction || ""); return <div key={`${String(factor.feature || factor.label || "factor")}-${index}`} className="flex items-center justify-between gap-3 border border-[#EEEAE3] p-2.5 text-[9px]"><span className="text-[#475467]">{textValue(factor.label, textValue(factor.feature, "Model factor"))}</span><span className={`shrink-0 font-semibold ${direction === "INCREASES_RISK" ? "text-[#A33A2B]" : direction === "REDUCES_RISK" ? "text-[#276447]" : "text-[#697386]"}`}>{direction ? direction.replaceAll("_", " ") : "Direction not supplied"}</span></div>; })}</div></div>}
                        {warnings.length > 0 && <div className="mt-4 border-t border-[#EEEAE3] pt-3"><p className="text-[9px] font-bold uppercase tracking-[.1em] text-[#81632B]">Data quality warnings</p><ul className="mt-2 list-disc space-y-1 pl-4 text-[9px] leading-5 text-[#697386]">{warnings.map((warning, index) => <li key={`${warning}-${index}`}>{warning}</li>)}</ul></div>}
                        {Object.keys(risk).length === 0 && <p className="mt-3 text-[10px] text-[#8992A1]">No risk explanation was returned with this application.</p>}
                      </section>

                      {(Object.keys(chainApplication).length > 0 || Object.keys(chainDecision).length > 0) && <section className="border border-[#E5DED2] p-4"><h4 className="text-[10px] font-bold uppercase tracking-[.12em] text-[#94702B]">Blockchain audit trail</h4><div className="mt-3 grid gap-3 sm:grid-cols-2"><div><p className="text-[9px] text-[#8992A1]">Application anchor</p><p className="mt-1 text-[10px] font-semibold">{textValue(chainApplication.status)}</p></div><div><p className="text-[9px] text-[#8992A1]">Decision anchor</p><p className="mt-1 text-[10px] font-semibold">{textValue(chainDecision.status)}</p></div></div><p className="mt-3 text-[9px] leading-5 text-[#8992A1]">This is an audit record only. The current contract does not move funds on-chain.</p></section>}
                    </div>
                  )}

                  {pending ? (
                    <div className="mt-5 border border-[#E5DED2] bg-[#FCF9F4] p-4">
                      <div className="flex items-center gap-2"><ShieldCheck size={14} className="text-[#94702B]" /><h4 className="text-[10px] font-bold uppercase tracking-[.12em] text-[#0B162C]">Record lender decision</h4></div>
                      <div className="mt-4 grid gap-3 lg:grid-cols-[210px_1fr]">
                        <label className="text-[10px] font-semibold text-[#344054]">Approved amount (INR)<input type="number" inputMode="numeric" min="1" max={loan.requestedAmount} step="1" value={draft.approvedAmount} onChange={(event) => setDrafts((current) => ({ ...current, [loan.id]: { ...draft, approvedAmount: event.target.value } }))} className="mt-2 h-10 w-full border border-[#DCD4C7] bg-white px-3 text-[11px] font-normal outline-none focus:border-[#C59B43]" /></label>
                        <label className="text-[10px] font-semibold text-[#344054]">Decision notes <span className="font-normal text-[#8992A1]">(required)</span><textarea value={draft.notes} rows={2} onChange={(event) => setDrafts((current) => ({ ...current, [loan.id]: { ...draft, notes: event.target.value } }))} placeholder="Document the rationale for this lending decision…" className="mt-2 w-full resize-y border border-[#DCD4C7] bg-white px-3 py-2 text-[11px] font-normal leading-5 outline-none focus:border-[#C59B43]" /></label>
                      </div>
                      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="max-w-lg text-[9px] leading-5 text-[#8992A1]">Approval records a decision only. No disbursement, tranche release, or repayment action is available through the supplied backend contract.</p><div className="flex gap-2"><button type="button" onClick={() => void submitDecision(loan, "REJECT")} disabled={busyLoan === loan.id} className="inline-flex h-10 items-center justify-center gap-2 border border-[#E8C9C3] bg-white px-4 text-[10px] font-semibold text-[#9F3028] hover:bg-[#FFF5F2] disabled:opacity-50">{busyLoan === loan.id ? <LoaderCircle size={13} className="animate-spin" /> : <XCircle size={13} />} Reject</button><button type="button" onClick={() => void submitDecision(loan, "APPROVE")} disabled={busyLoan === loan.id} className="inline-flex h-10 items-center justify-center gap-2 bg-[#0B162C] px-4 text-[10px] font-semibold text-white hover:bg-[#182947] disabled:opacity-50">{busyLoan === loan.id ? <LoaderCircle size={13} className="animate-spin" /> : <CheckCircle2 size={13} />} Approve</button></div></div>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center gap-2 border border-[#EEEAE3] bg-[#FCF9F4] p-3 text-[9px] text-[#697386]"><ShieldCheck size={13} className="text-[#8992A1]" /> This application already has a lender decision recorded.</div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-[#E5DED2] bg-[#FCF9F4] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-[#8992A1]">Page {page} of {totalPages} · {totalItems} applications available in this queue</p>
          <div className="flex gap-2"><button type="button" onClick={() => void load(Math.max(1, page - 1))} disabled={loading || page <= 1} className="inline-flex h-9 items-center gap-1 border border-[#E5DED2] bg-white px-3 text-[10px] font-semibold disabled:opacity-40"><ChevronLeft size={13} /> Previous</button><button type="button" onClick={() => void load(Math.min(totalPages, page + 1))} disabled={loading || page >= totalPages} className="inline-flex h-9 items-center gap-1 border border-[#E5DED2] bg-white px-3 text-[10px] font-semibold disabled:opacity-40">Next <ChevronRight size={13} /></button></div>
        </div>
      </section>

      <section className="flex items-start gap-3 border border-[#E5DED2] bg-white p-4"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#94702B]" /><p className="text-[10px] leading-5 text-[#697386]"><strong className="text-[#344054]">Decision governance:</strong> the model output is decision support, not an automatic approval. Validate borrower information and document the human decision. CIBIL values are borrower-provided and unverified. Approvals do not trigger disbursement.</p></section>
    </div>
  );
}

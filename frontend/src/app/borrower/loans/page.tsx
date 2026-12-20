"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, ArrowRight, FileText, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { getBorrowerWorkspace, isLocalOnlyLoan, mergeLoanRecords, SHARED_LOAN_APPLICATIONS_EVENT } from "../../../lib/borrower/workspace";
import {
  getLoans,
  getLoan,
  getLoanRisk,
  getLoanBlockchain,
  retryLoanBlockchain,
  type LoanRecord,
} from "../../../lib/api/udyamflow";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

type DataState = Record<string, unknown> | null;
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

export default function BorrowerLoansPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedLoan, setSelectedLoan] = useState<LoanRecord | null>(null);
  const [risk, setRisk] = useState<DataState>(null);
  const [blockchain, setBlockchain] = useState<DataState>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [retryingChain, setRetryingChain] = useState(false);
  const [chainMessage, setChainMessage] = useState("");
  const lenderDecision = asRecord(selectedLoan?.decision);

  const loadLoans = useCallback(async () => {
    setLoading(true);
    const local = getBorrowerWorkspace(user?.id || user?.email || "guest").loans;
    let records = local;
    if (!isDemoSession) {
      try {
        const result = await getLoans(authorizedFetch, { page: 1, limit: 100, sortBy: "applicationDate", order: "desc" });
        if (result.data.length) records = mergeLoanRecords(local.filter(isLocalOnlyLoan), result.data);
      } catch {
        records = local;
      }
    }
    setLoans(records);
    if (records.length) {
      const queryId = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("loanId") : null;
      setSelectedId((current) => current && records.some((item) => item.id === current) ? current : (queryId && records.some((item) => item.id === queryId) ? queryId : records[0].id));
    } else {
      setSelectedId("");
      setSelectedLoan(null);
    }
    setLoading(false);
  }, [authorizedFetch, isDemoSession, user?.email, user?.id]);

  useEffect(() => { void loadLoans(); }, [loadLoans]);

  const loadDetail = useCallback(async (loanId: string) => {
    if (!loanId) return;
    setSelectedId(loanId);
    setDetailLoading(true);
    setDetailError("");
    setRisk(null);
    setBlockchain(null);
    const local = getBorrowerWorkspace(user?.id || user?.email || "guest").loans.find((loan) => loan.id === loanId);
    if (local && isLocalOnlyLoan(local)) {
      setSelectedLoan(local);
      setRisk(local.risk ? local.risk as unknown as Record<string, unknown> : { _unavailable: "Assessment details are not available." });
      setBlockchain({ enabled: false, application: { status: "NOT_CONNECTED" } });
      setDetailLoading(false);
      return;
    }
    try {
      const detail = await getLoan(authorizedFetch, loanId);
      setSelectedLoan(detail.data);
      const [riskResult, chainResult] = await Promise.allSettled([
        getLoanRisk(authorizedFetch, loanId),
        getLoanBlockchain(authorizedFetch, loanId),
      ]);
      if (riskResult.status === "fulfilled") setRisk(riskResult.value.data);
      else if (detail.data.risk) setRisk(detail.data.risk as unknown as Record<string, unknown>);
      else setRisk({ _unavailable: riskResult.reason instanceof Error ? riskResult.reason.message : "No stored assessment." });
      if (chainResult.status === "fulfilled") setBlockchain(chainResult.value.data);
      else setBlockchain({ _unavailable: chainResult.reason instanceof Error ? chainResult.reason.message : "Blockchain status unavailable." });
    } catch (cause) {
      if (local) {
        setSelectedLoan(local);
        setRisk(local.risk ? local.risk as unknown as Record<string, unknown> : { _unavailable: "Assessment details are not available." });
        setBlockchain({ enabled: false, application: { status: "NOT_CONNECTED" } });
      } else {
        setSelectedLoan(null);
        setDetailError(cause instanceof Error ? cause.message : "Unable to load loan details.");
      }
    } finally {
      setDetailLoading(false);
    }
  }, [authorizedFetch, isDemoSession, user?.email, user?.id]);

  useEffect(() => {
    if (!selectedId) return;
    void loadDetail(selectedId);
    // loadDetail is stable for the authenticated session; this effect follows loan selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const refreshAll = useCallback(async () => {
    await loadLoans();
    if (selectedId) await loadDetail(selectedId);
  }, [loadLoans, loadDetail, selectedId]);

  useEffect(() => {
    const refresh = () => { void refreshAll(); };
    window.addEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SHARED_LOAN_APPLICATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refreshAll]);

  const retryBlockchain = async () => {
    if (!selectedLoan || retryingChain) return;
    setRetryingChain(true);
    setChainMessage("");
    try {
      const result = await retryLoanBlockchain(authorizedFetch, selectedLoan.id);
      setBlockchain(result.data);
      setChainMessage("Blockchain retry request completed. Review the returned status below.");
    } catch (cause) {
      setChainMessage(cause instanceof Error ? cause.message : "Blockchain retry failed.");
    } finally {
      setRetryingChain(false);
    }
  };

  const riskData = risk && !("_unavailable" in risk) ? risk : null;
  const riskExplanation = riskData?.explanation && typeof riskData.explanation === "object"
    ? riskData.explanation as Record<string, unknown>
    : null;
  const recommendation = riskData?.recommendation && typeof riskData.recommendation === "object"
    ? riskData.recommendation as Record<string, unknown>
    : null;
  const topFactors = Array.isArray(riskExplanation?.topFactors)
    ? riskExplanation.topFactors.filter((factor): factor is Record<string, unknown> => Boolean(factor) && typeof factor === "object")
    : [];
  const chainApplication = blockchain && typeof blockchain.application === "object" && blockchain.application
    ? blockchain.application as Record<string, unknown>
    : null;

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">Borrower workspace</p><h1 className="mt-3 font-display text-[28px] font-semibold tracking-[-1px]">Loan records</h1><p className="mt-2 text-[12px] text-[#697386]">Your application portfolio, assessment summaries and audit status.</p></div>
        <div className="flex gap-2"><button onClick={() => void refreshAll()} disabled={loading || detailLoading} className="inline-flex items-center gap-2 border border-[#DCD4C7] bg-white px-4 py-2 text-[10px] font-semibold disabled:opacity-50"><RefreshCw size={13} /> Refresh</button><Link href="/borrower/applications/new" className="inline-flex items-center gap-2 bg-[#0B162C] px-4 py-2 text-[10px] font-semibold text-white">New application <ArrowRight size={13} /></Link></div>
      </section>

      {loading ? <div className="flex items-center gap-2 border border-[#E5DED2] bg-white p-6 text-[11px] text-[#697386]"><LoaderCircle size={15} className="animate-spin" /> Loading loan records…</div> : loans.length === 0 ? <div className="border border-[#E5DED2] bg-white px-6 py-16 text-center"><FileText size={25} className="mx-auto text-[#94702B]" /><h2 className="mt-4 text-[15px] font-semibold">No loan records yet</h2><p className="mt-2 text-[11px] text-[#697386]">Once you submit a loan application, its status and assessment will appear here.</p></div> : (
        <div className="grid items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <section className="border border-[#E5DED2] bg-white">
            <div className="border-b border-[#E5DED2] p-4"><h2 className="text-[12px] font-semibold">Your applications ({loans.length})</h2></div>
            <div className="divide-y divide-[#EEEAE3]">
              {loans.map((loan) => <button key={loan.id} onClick={() => setSelectedId(loan.id)} className={`block w-full p-4 text-left transition hover:bg-[#FCF9F4] ${selectedId === loan.id ? "border-l-2 border-[#C59B43] bg-[#FCF9F4]" : "border-l-2 border-transparent"}`}>
                <p className="text-[10px] font-semibold text-[#94702B]">{loan.loanNumber || loan.id}</p><p className="mt-2 text-[12px] font-semibold text-[#0B162C]">{loan.product?.name || loan.product?.productId || "Loan application"}</p><p className="mt-1 text-[10px] text-[#697386]">{money(loan.requestedAmount)} · {loan.status.replaceAll("_", " ")}</p>
              </button>)}
            </div>
          </section>

          <section className="min-w-0 border border-[#E5DED2] bg-white p-5 sm:p-7">
            {detailLoading ? <div className="flex items-center gap-2 py-10 text-[11px] text-[#697386]"><LoaderCircle size={15} className="animate-spin" /> Loading application details, risk and blockchain status…</div> : detailError ? <div role="alert" className="text-[11px] leading-6 text-[#9F3028]">{detailError}</div> : selectedLoan ? <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5DED2] pb-5"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">{selectedLoan.loanNumber || selectedLoan.id}</p><h2 className="mt-2 text-[20px] font-semibold text-[#0B162C]">{selectedLoan.product?.name || "Loan application"}</h2><p className="mt-1 text-[11px] text-[#697386]">{selectedLoan.purpose}</p></div><span className="border border-[#E9DFC9] bg-[#FBF7EF] px-3 py-2 text-[10px] font-semibold text-[#81632B]">{selectedLoan.status.replaceAll("_", " ")}</span></div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3"><div className="bg-[#FCF9F4] p-4"><p className="text-[9px] text-[#697386]">Requested amount</p><p className="mt-2 text-[18px] font-semibold">{money(selectedLoan.requestedAmount)}</p></div><div className="bg-[#FCF9F4] p-4"><p className="text-[9px] text-[#697386]">Tenure</p><p className="mt-2 text-[18px] font-semibold">{selectedLoan.tenureMonths} months</p></div><div className="bg-[#FCF9F4] p-4"><p className="text-[9px] text-[#697386]">Assessment</p><p className="mt-2 text-[14px] font-semibold">{selectedLoan.assessmentStatus || "PENDING"}</p></div></div>
              {selectedLoan.status === "APPROVED" && typeof selectedLoan.approvedAmount === "number" && <div className="mt-4 grid gap-3 border border-[#C9DDCF] bg-[#F5FAF5] p-4 sm:grid-cols-2"><div><p className="text-[9px] text-[#557461]">Approved amount</p><p className="mt-1 text-[19px] font-semibold text-[#245A3D]">{money(selectedLoan.approvedAmount)}</p></div><div><p className="text-[9px] text-[#557461]">Interest rate</p><p className="mt-1 text-[19px] font-semibold text-[#245A3D]">{typeof selectedLoan.interestRate === "number" ? `${selectedLoan.interestRate}% p.a.` : "As per lender agreement"}</p></div></div>}
              {Object.keys(lenderDecision).length > 0 && <div className="mt-4 border border-[#E5DED2] bg-[#FCF9F4] p-4"><p className="text-[9px] font-semibold uppercase tracking-wider text-[#697386]">Lender decision</p><p className="mt-2 text-[11px] font-semibold">{String(lenderDecision.status || selectedLoan.status).replaceAll("_", " ")}</p><p className="mt-1 text-[10px] leading-5 text-[#697386]">{String(lenderDecision.notes || "No decision note was provided.")}</p>{typeof lenderDecision.decidedAt === "string" && <p className="mt-2 text-[9px] text-[#8992A1]">Recorded {new Date(lenderDecision.decidedAt).toLocaleString("en-IN")}</p>}</div>}
              <div className="mt-4 border border-[#E5DED2] bg-white p-4"><p className="text-[9px] font-semibold uppercase tracking-wider text-[#697386]">CIBIL information</p><p className="mt-2 text-[13px] font-semibold">{selectedLoan.cibil?.score ?? "Not provided"}</p><p className="mt-1 text-[9px] text-[#8992A1]">Source: {selectedLoan.cibil?.source || "Not provided"} · Status: {selectedLoan.cibil?.verificationStatus || "UNVERIFIED"}. This score is not independently verified and is not used by the current ML model.</p></div>

              <div className="mt-6 border-t border-[#E5DED2] pt-5"><div className="flex items-center gap-2"><Activity size={15} className="text-[#94702B]" /><h3 className="text-[12px] font-semibold">Risk assessment</h3></div>
                {riskData ? <>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[9px] text-[#697386]">Estimated probability of default</p><p className="mt-1 text-[25px] font-semibold">{typeof riskData.defaultProbability === "number" ? `${(riskData.defaultProbability * 100).toFixed(1)}%` : "—"}</p></div><span className="border border-[#E5DED2] px-3 py-2 text-[10px] font-semibold">{String(riskData.riskCategory || "NO RISK RESULT")}</span></div>
                  <p className="mt-3 text-[10px] leading-5 text-[#697386]">{String(riskExplanation?.summary || "Risk assessment is stored by the backend. Review the details with the lender.")}</p>
                  {recommendation && <div className="mt-4 grid gap-3 border border-[#E5DED2] bg-[#FCF9F4] p-4 sm:grid-cols-[auto_1fr]"><div><p className="text-[8px] font-semibold uppercase tracking-wider text-[#697386]">Indicative amount</p><p className="mt-1 text-[17px] font-semibold">{typeof recommendation.amount === "number" ? money(recommendation.amount) : "Not available"}</p></div><div><p className="text-[8px] font-semibold uppercase tracking-wider text-[#697386]">Assessment note</p><p className="mt-1 text-[10px] leading-5 text-[#697386]">{String(recommendation.reason || (recommendation.manualReviewRequired ? "Additional lender review is required." : "No additional review flag was returned."))}</p></div></div>}
                  {topFactors.length > 0 && <div className="mt-4"><p className="text-[9px] font-semibold uppercase tracking-wider text-[#697386]">Key assessment factors</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{topFactors.map((factor, index) => { const impact = String(factor.impact || "review").toLowerCase(); const positive = ["positive", "favorable", "favourable"].includes(impact); const negative = ["negative", "unfavorable", "unfavourable"].includes(impact); return <div key={`${String(factor.feature || "factor")}-${index}`} className="flex items-center justify-between gap-3 border border-[#EEEAE3] px-3 py-2"><span className="text-[9px] font-medium text-[#4F5B6D]">{String(factor.feature || "Assessment factor").replaceAll("_", " ")}</span><span className={`shrink-0 text-[8px] font-semibold uppercase ${positive ? "text-[#397653]" : negative ? "text-[#A3453B]" : "text-[#98732D]"}`}>{impact}</span></div>; })}</div></div>}
                  {Array.isArray(riskData.dataQualityWarnings) && <ul className="mt-3 list-disc space-y-1 pl-5 text-[9px] leading-5 text-[#94702B]">{(riskData.dataQualityWarnings as string[]).map((warning, index) => <li key={index}>{warning}</li>)}</ul>}
                </> : <p className="mt-3 text-[10px] leading-5 text-[#697386]">{risk && "_unavailable" in risk ? String(risk._unavailable) : "No completed risk assessment is available yet."}</p>}
                <p className="mt-3 text-[9px] leading-5 text-[#8992A1]">Risk estimates are advisory and do not constitute a lending decision. A human lender makes the final decision.</p>
              </div>

              <div className="mt-6 border-t border-[#E5DED2] pt-5"><div className="flex items-center gap-2"><ShieldCheck size={15} className="text-[#94702B]" /><h3 className="text-[12px] font-semibold">Blockchain audit status</h3></div>
                {blockchain ? <><p className="mt-3 text-[11px] font-semibold">Enabled: {String(blockchain.enabled)}</p><p className="mt-1 text-[10px] text-[#697386]">Application anchor: {String(chainApplication?.status || (blockchain && "_unavailable" in blockchain ? blockchain._unavailable : "NOT REPORTED"))}</p>{chainApplication?.transactionHash && <p className="mt-2 break-all text-[9px] text-[#697386]">Transaction: {String(chainApplication.transactionHash)}</p>}{blockchain.verification && <p className="mt-2 text-[10px] text-[#697386]">Verification: {String(((blockchain.verification as Record<string, unknown>).application as Record<string, unknown> | undefined)?.status || "Not available")}</p>}{blockchain.enabled === true && ["FAILED", "NOT_CONFIGURED"].includes(String(chainApplication?.status)) && ["PENDING_LENDER_DECISION", "APPROVED", "REJECTED"].includes(selectedLoan.status) && <button onClick={() => void retryBlockchain()} disabled={retryingChain} className="mt-3 inline-flex items-center gap-2 border border-[#DCD4C7] px-3 py-2 text-[10px] font-semibold hover:bg-[#F4EFE6] disabled:opacity-50">{retryingChain ? <LoaderCircle size={12} className="animate-spin" /> : <ShieldCheck size={12} />} Retry blockchain record</button>}</> : <p className="mt-3 text-[10px] text-[#697386]">Blockchain status unavailable.</p>}
                {chainMessage && <p role="status" className="mt-3 text-[10px] leading-5 text-[#697386]">{chainMessage}</p>}
                <p className="mt-3 text-[9px] leading-5 text-[#8992A1]">The chain stores a tamper-evident audit record only; no funds move on-chain.</p>
              </div>
            </> : <p className="py-10 text-[11px] text-[#697386]">Select an application to inspect its status.</p>}
          </section>
        </div>
      )}
      <Link href="/borrower" className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#697386] hover:text-[#0B162C]"><ArrowLeft size={13} /> Back to overview</Link>
    </div>
  );
}

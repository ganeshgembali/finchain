"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleAlert, FileText, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import SignOutButton from "../../../components/auth/SignOutButton";
import { getLoans, type LoanRecord } from "../../../lib/api/udyamflow";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

export default function AuditorDashboardPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (isDemoSession) throw new Error("Sign in with a backend auditor account to load read-only loan records.");
      const result = await getLoans(authorizedFetch, { page: 1, limit: 100, sortBy: "applicationDate", order: "desc" });
      setLoans(result.data);
      setTotal(result.meta?.total ?? result.data.length);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load audit records.");
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch, isDemoSession]);

  useEffect(() => { void load(); }, [load]);

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#0B162C]">
      <header className="border-b border-[#E5DED2] bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8"><span className="font-display text-lg font-semibold tracking-[-.7px]">Udyam<span className="text-[#9A742F]">Flow</span><span className="ml-3 border-l border-[#E5DED2] pl-3 text-xs font-medium text-[#697386]">Auditor workspace</span></span><div className="flex items-center gap-4"><span className="hidden text-xs text-[#697386] sm:inline">{user?.name}</span><SignOutButton /></div></div></header>
      <section className="mx-auto max-w-7xl space-y-7 px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9A742F]">Independent oversight</p><h1 className="mt-3 font-display text-3xl font-semibold tracking-[-1.2px]">Read-only loan audit view</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#697386]">Loan records available to the auditor role through GET /loans. The current contract does not grant auditors the blockchain detail endpoint.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border border-[#E5DED2] bg-white px-4 py-2 text-[10px] font-semibold disabled:opacity-50"><RefreshCw size={13} /> Refresh</button></div>
        {error && <div role="alert" className="border border-[#E8C9C3] bg-[#FFF5F2] p-4 text-[11px] leading-5 text-[#9F3028]"><div className="flex items-center gap-2 font-semibold"><CircleAlert size={14} /> Audit data unavailable</div><p className="mt-1">{error}</p></div>}
        <div className="grid gap-4 sm:grid-cols-3"><article className="border border-[#E5DED2] bg-white p-5"><p className="text-[10px] text-[#697386]">Total loan records</p><p className="mt-3 text-2xl font-semibold">{loading ? "—" : total}</p></article><article className="border border-[#E5DED2] bg-white p-5"><p className="text-[10px] text-[#697386]">Pending lender decision</p><p className="mt-3 text-2xl font-semibold">{loading ? "—" : loans.filter((loan) => loan.status === "PENDING_LENDER_DECISION").length}</p></article><article className="border border-[#E5DED2] bg-white p-5"><p className="text-[10px] text-[#697386]">Approved records</p><p className="mt-3 text-2xl font-semibold">{loading ? "—" : loans.filter((loan) => loan.status === "APPROVED").length}</p></article></div>
        <section className="border border-[#E5DED2] bg-white"><div className="flex items-center gap-2 border-b border-[#E5DED2] p-5"><ShieldCheck size={16} className="text-[#94702B]" /><div><h2 className="text-[13px] font-semibold">Loan records</h2><p className="mt-1 text-[10px] text-[#8992A1]">Read-only data returned by the backend.</p></div></div>{loading ? <div className="flex items-center gap-2 p-6 text-[11px] text-[#697386]"><LoaderCircle size={15} className="animate-spin" /> Loading audit records…</div> : loans.length === 0 ? <div className="px-5 py-12 text-center text-[11px] text-[#697386]"><FileText size={23} className="mx-auto mb-3 text-[#94702B]" />No loan records found.</div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="border-b border-[#E5DED2] bg-[#FBF9F5]"><tr>{["Loan", "Product", "Amount", "Status", "Assessment"].map((heading) => <th key={heading} className="px-5 py-4 text-[9px] font-bold uppercase tracking-wider text-[#8992A1]">{heading}</th>)}</tr></thead><tbody>{loans.map((loan) => <tr key={loan.id} className="border-b border-[#EEEAE3]"><td className="px-5 py-4 text-[10px] font-semibold text-[#94702B]">{loan.loanNumber || loan.id}</td><td className="px-5 py-4 text-[10px]">{loan.product?.name || loan.product?.productId || "—"}</td><td className="px-5 py-4 text-[10px] font-semibold">{money(loan.requestedAmount)}</td><td className="px-5 py-4 text-[10px]">{loan.status.replaceAll("_", " ")}</td><td className="px-5 py-4 text-[10px]">{loan.assessmentStatus || "—"}</td></tr>)}</tbody></table></div>}</section>
        <p className="border border-[#E9DFC9] bg-[#FBF7EF] p-4 text-[10px] leading-5 text-[#776747]">Blockchain verification details, document evidence and identity verification records are not exposed to the auditor role by the supplied contract. This page does not invent those records.</p>
      </section>
    </main>
  );
}

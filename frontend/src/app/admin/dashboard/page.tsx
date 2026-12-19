"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, CircleAlert, FileText, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { getLoans, type LoanRecord } from "../../../lib/api/udyamflow";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

export default function AdminDashboardPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (isDemoSession) throw new Error("Sign in with a backend admin account to load platform-wide loan records.");
      const result = await getLoans(authorizedFetch, { page: 1, limit: 100, sortBy: "applicationDate", order: "desc" });
      setLoans(result.data);
      setTotal(result.meta?.total ?? result.data.length);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load platform loan records.");
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch, isDemoSession]);

  useEffect(() => { void load(); }, [load]);

  const pending = loans.filter((loan) => loan.status === "PENDING_LENDER_DECISION").length;
  const approved = loans.filter((loan) => loan.status === "APPROVED").length;
  const requested = loans.reduce((sum, loan) => sum + (Number(loan.requestedAmount) || 0), 0);
  const cards = [
    { label: "Total applications", value: loading ? "—" : String(total), note: "GET /loans total" , icon: FileText },
    { label: "Pending lender decision", value: loading ? "—" : String(pending), note: "In the loaded result page", icon: Activity },
    { label: "Approved", value: loading ? "—" : String(approved), note: "Approval is not disbursement", icon: ShieldCheck },
    { label: "Requested amount", value: loading ? "—" : money(requested), note: "Sum of loaded records", icon: FileText },
  ];

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">Platform administration</p><h1 className="mt-3 font-display text-[28px] font-semibold tracking-[-1px]">Platform overview</h1><p className="mt-2 text-[12px] text-[#697386]">Live loan records visible to the signed-in administrator{user?.name ? ` · ${user.name}` : ""}.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border border-[#E5DED2] bg-white px-4 py-2 text-[10px] font-semibold disabled:opacity-50"><RefreshCw size={13} /> Refresh</button></section>
      {error && <div role="alert" className="border border-[#E8C9C3] bg-[#FFF5F2] p-4 text-[11px] leading-5 text-[#9F3028]"><div className="flex items-center gap-2 font-semibold"><CircleAlert size={14} /> Could not load platform loans</div><p className="mt-1">{error}</p></div>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card) => { const Icon = card.icon; return <article key={card.label} className="border border-[#E5DED2] bg-white p-5"><div className="flex items-center justify-between"><p className="text-[11px] font-semibold text-[#697386]">{card.label}</p><Icon size={17} className="text-[#94702B]" /></div><p className="mt-5 font-display text-[25px] font-semibold text-[#0B162C]">{card.value}</p><p className="mt-2 text-[10px] text-[#8992A1]">{card.note}</p></article>; })}</section>
      <section className="border border-[#E5DED2] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DED2] p-5"><div><h2 className="text-[14px] font-semibold">Recent loan records</h2><p className="mt-1 text-[10px] text-[#8992A1]">Data from the admin-scoped GET /loans endpoint.</p></div><Link href="/admin/loans" className="text-[10px] font-semibold text-[#94702B]">Open loan management</Link></div>
        {loading ? <div className="flex items-center gap-2 p-6 text-[11px] text-[#697386]"><LoaderCircle size={15} className="animate-spin" /> Loading platform records…</div> : loans.length === 0 ? <p className="px-5 py-12 text-center text-[11px] text-[#697386]">No loan records are available.</p> : <div className="divide-y divide-[#EEEAE3]">{loans.slice(0, 8).map((loan) => <div key={loan.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-[10px] font-semibold text-[#94702B]">{loan.loanNumber || loan.id}</p><p className="mt-1 text-[12px] font-semibold">{loan.product?.name || loan.product?.productId || "Loan application"}</p><p className="mt-1 text-[10px] text-[#697386]">{loan.status.replaceAll("_", " ")} · Assessment {loan.assessmentStatus || "PENDING"}</p></div><p className="text-[12px] font-semibold">{money(loan.requestedAmount)}</p></div>)}</div>}
      </section>
      <section className="border border-[#E9DFC9] bg-[#FBF7EF] p-4 text-[10px] leading-5 text-[#776747]"><strong>API scope:</strong> this contract exposes admin-scoped loan records, but does not expose user-directory, system-activity, disbursement or repayment endpoints. Those screens are marked unavailable rather than filled with fabricated metrics.</section>
    </div>
  );
}

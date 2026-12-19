"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert, FileText, LoaderCircle, RefreshCw, Search } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { getLoans, type LoanRecord } from "../../../lib/api/udyamflow";

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function AdminLoansPage() {
  const { authorizedFetch, isDemoSession } = useAuth();
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (isDemoSession) throw new Error("Sign in with a backend admin account to view live platform loan records.");
      const result = await getLoans(authorizedFetch, { page: 1, limit: 100, sortBy: "applicationDate", order: "desc" });
      setLoans(result.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load platform loans.");
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch, isDemoSession]);

  useEffect(() => { void load(); }, [load]);

  const filteredLoans = useMemo(() => loans.filter((loan) => {
    const searchable = [loan.id, loan.loanNumber || "", loan.product?.name || "", loan.product?.productId || "", loan.purpose].join(" ").toLowerCase();
    return searchable.includes(search.toLowerCase()) && (status === "ALL" || loan.status === status);
  }), [loans, search, status]);

  const statuses = Array.from(new Set(loans.map((loan) => loan.status)));

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">Platform management</p><h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-1px]">Loan management</h2><p className="mt-2 text-[13px] text-[#697386]">Platform-wide loans returned by the role-scoped GET /loans endpoint.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border border-[#E5DED2] bg-white px-4 py-2 text-[10px] font-semibold disabled:opacity-50"><RefreshCw size={13} /> Refresh</button></section>
      {error && <div role="alert" className="border border-[#E8C9C3] bg-[#FFF5F2] p-4 text-[11px] leading-5 text-[#9F3028]"><div className="flex items-center gap-2 font-semibold"><CircleAlert size={14} /> Could not load loans</div><p className="mt-1">{error}</p></div>}
      <section className="grid gap-4 sm:grid-cols-3">{[{ label: "Total records", value: loans.length }, { label: "Awaiting lender decision", value: loans.filter((loan) => loan.status === "PENDING_LENDER_DECISION").length }, { label: "Approved", value: loans.filter((loan) => loan.status === "APPROVED").length }].map((item) => <article key={item.label} className="border border-[#E5DED2] bg-white p-5"><p className="text-[11px] text-[#697386]">{item.label}</p><p className="mt-3 font-display text-[27px] font-semibold">{loading ? "—" : item.value}</p></article>)}</section>
      <section className="border border-[#E5DED2] bg-white">
        <div className="border-b border-[#E5DED2] p-5 sm:p-6"><h3 className="font-display text-[16px] font-semibold">Platform loan records</h3><p className="mt-1 text-[11px] text-[#8992A1]">Search by loan ID, loan number, product or purpose.</p><div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px]"><div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8992A1]" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search loan records…" className="h-11 w-full border border-[#E5DED2] bg-[#FCF9F4] pl-10 pr-3 text-[12px] outline-none focus:border-[#C59B43]" /></div><select value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 border border-[#E5DED2] bg-[#FCF9F4] px-3 text-[12px] outline-none focus:border-[#C59B43]"><option value="ALL">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></div></div>
        {loading ? <div className="flex items-center gap-2 p-8 text-[11px] text-[#697386]"><LoaderCircle size={15} className="animate-spin" /> Loading platform loans…</div> : filteredLoans.length === 0 ? <div className="px-5 py-14 text-center"><FileText size={24} className="mx-auto text-[#94702B]" /><p className="mt-3 text-[12px] font-semibold">No matching loan records</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] border-collapse text-left"><thead><tr className="border-b border-[#E5DED2] bg-[#FBF9F5]">{["Loan ID", "Product", "Purpose", "Requested", "Tenure", "Assessment", "Status"].map((heading) => <th key={heading} className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1]">{heading}</th>)}</tr></thead><tbody>{filteredLoans.map((loan) => <tr key={loan.id} className="border-b border-[#EEEAE3] hover:bg-[#FCF9F4]"><td className="px-5 py-4 text-[11px] font-semibold text-[#9A742F]">{loan.loanNumber || loan.id}</td><td className="px-5 py-4 text-[11px] font-semibold">{loan.product?.name || loan.product?.productId || "—"}</td><td className="max-w-[220px] px-5 py-4 text-[10px] text-[#697386]">{loan.purpose}</td><td className="px-5 py-4 text-[11px] font-semibold">{formatCurrency(loan.requestedAmount)}</td><td className="px-5 py-4 text-[10px] text-[#697386]">{loan.tenureMonths} mo.</td><td className="px-5 py-4 text-[10px] text-[#697386]">{loan.assessmentStatus || "—"}</td><td className="px-5 py-4 text-[10px] font-semibold">{loan.status.replaceAll("_", " ")}</td></tr>)}</tbody></table></div>}
        <div className="border-t border-[#E5DED2] px-5 py-4 text-[10px] text-[#8992A1]">Showing {filteredLoans.length} of {loans.length} records.</div>
      </section>
    </div>
  );
}

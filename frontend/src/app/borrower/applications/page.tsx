"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, CircleAlert, FilePlus2, Search, SlidersHorizontal } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { useBorrowerWorkspace } from "../../../lib/borrower/useBorrowerWorkspace";
import type { LoanRecord } from "../../../lib/api/udyamflow";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);
const date = (value?: string) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const statusTone = (status: string) => ["APPROVED", "ACTIVE"].includes(status) ? "border-[#C9DDCF] bg-[#F1F7F2] text-[#276447]" : ["REJECTED", "CANCELLED"].includes(status) ? "border-[#E8C9C3] bg-[#FFF5F2] text-[#9F3028]" : "border-[#E9DFC9] bg-[#FBF7EF] text-[#81632B]";

export default function BorrowerApplicationsPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const { workspace, loading, error, load } = useBorrowerWorkspace(user, isDemoSession, authorizedFetch);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const loans = workspace?.loans || [];
  const filtered = useMemo(() => loans.filter((loan) => {
    const matchesFilter = filter === "ALL" || (filter === "PENDING" ? ["PENDING_LENDER_DECISION", "UNDER_REVIEW", "SUBMITTED"].includes(loan.status) : loan.status === filter);
    const search = `${loan.loanNumber || loan.id} ${loan.product?.name || ""} ${loan.purpose}`.toLowerCase();
    return matchesFilter && search.includes(query.toLowerCase());
  }), [loans, filter, query]);

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#9A742F]">Funding activity</p><h1 className="mt-3 text-[28px] font-semibold tracking-[-1px]">My applications</h1><p className="mt-2 text-[11px] text-[#788294]">Follow every request from assessment through lender decision.</p></div><div className="flex gap-2"><button onClick={() => void load()} className="border border-[#E2DCCF] bg-white px-4 py-3 text-[9px] font-semibold text-[#657084]">Refresh</button><Link href="/borrower/applications/new" className="inline-flex items-center gap-2 bg-[#101C32] px-4 py-3 text-[9px] font-bold text-white">New application <FilePlus2 size={13} /></Link></div></section>

      {error && <div className="flex items-start gap-2 border border-[#E9DFC9] bg-[#FBF7EF] p-3 text-[10px] leading-5 text-[#81632B]"><CircleAlert size={14} className="mt-0.5 shrink-0" />{error}</div>}

      <section className="grid gap-3 sm:grid-cols-3">{[{ label: "Total requests", value: loans.length }, { label: "In review", value: loans.filter((loan) => ["PENDING_LENDER_DECISION", "UNDER_REVIEW", "SUBMITTED"].includes(loan.status)).length }, { label: "Decided", value: loans.filter((loan) => ["APPROVED", "REJECTED"].includes(loan.status)).length }].map((item) => <article key={item.label} className="border border-[#E8E2D8] bg-white p-4"><p className="text-[9px] text-[#8991A0]">{item.label}</p><p className="mt-2 text-[23px] font-semibold">{item.value}</p></article>)}</section>

      <section className="border border-[#E8E2D8] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEAE3] p-4 sm:p-5"><div><h2 className="text-[12px] font-semibold">Application records</h2><p className="mt-1 text-[9px] text-[#9299A5]">{filtered.length} of {loans.length} applications</p></div><div className="flex w-full flex-wrap gap-2 sm:w-auto"><label className="relative min-w-[180px] flex-1 sm:flex-none"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9299A5]"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search applications" className="h-9 w-full border border-[#E8E2D8] pl-9 pr-3 text-[10px] outline-none focus:border-[#C5A65E]" /></label><label className="flex h-9 items-center gap-2 border border-[#E8E2D8] px-2"><SlidersHorizontal size={12} className="text-[#8991A0]"/><select value={filter} onChange={(event) => setFilter(event.target.value)} className="bg-transparent text-[9px] outline-none"><option value="ALL">All statuses</option><option value="PENDING">In review</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select></label></div></div>
        <div className="divide-y divide-[#F0ECE5]">
          {filtered.map((loan: LoanRecord) => <article key={loan.id} className="grid gap-4 px-4 py-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-bold text-[#9A742F]">{loan.loanNumber || loan.id}</span><span className={`border px-2 py-1 text-[8px] font-bold ${statusTone(loan.status)}`}>{loan.status.replaceAll("_", " ")}</span></div><h3 className="mt-2 text-[12px] font-semibold">{loan.product?.name || "Business loan"}</h3><p className="mt-1 max-w-[700px] text-[9px] leading-5 text-[#788294]">{loan.purpose}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[9px] text-[#9299A5]"><span className="inline-flex items-center gap-1"><CalendarDays size={11}/>{date(loan.applicationDate)}</span><span>{loan.tenureMonths} month tenure</span><span>Assessment: {loan.assessmentStatus || "Pending"}</span></div></div><div className="flex items-center justify-between gap-4 lg:justify-end"><div className="text-left lg:text-right"><p className="text-[8px] text-[#9299A5]">Requested amount</p><p className="mt-1 text-[14px] font-semibold">{money(loan.requestedAmount)}</p></div><Link href={`/borrower/loans?loanId=${encodeURIComponent(loan.id)}`} className="inline-flex items-center gap-2 border border-[#E2DCCF] px-3 py-2.5 text-[9px] font-semibold hover:border-[#C5A65E]">Details <ArrowRight size={12}/></Link></div></article>)}
          {!filtered.length && <div className="px-6 py-16 text-center"><Search size={22} className="mx-auto text-[#B2A88F]"/><h3 className="mt-3 text-[12px] font-semibold">No matching applications</h3><p className="mt-1 text-[9px] text-[#9299A5]">Adjust your search or choose another status.</p><button onClick={() => { setQuery(""); setFilter("ALL"); }} className="mt-4 text-[9px] font-bold text-[#9A742F]">Clear filters</button></div>}
        </div>
      </section>
      {loading && <p className="text-[9px] text-[#9299A5]">Checking for updated application activity…</p>}
    </div>
  );
}

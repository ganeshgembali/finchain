"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, CalendarClock, CheckCircle2, CircleHelp, WalletCards } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { useBorrowerWorkspace } from "../../../lib/borrower/useBorrowerWorkspace";
import type { RepaymentEntry } from "../../../lib/borrower/workspace";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);
const numberValue = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) ? value : fallback;

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, last));
  return next;
}

function calculateEmi(principal: number, annualRate: number, tenure: number) {
  const monthlyRate = annualRate / 1200;
  if (monthlyRate <= 0) return principal / tenure;
  const factor = (1 + monthlyRate) ** tenure;
  return principal * monthlyRate * factor / (factor - 1);
}

export default function BorrowerRepaymentsPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const { workspace, update } = useBorrowerWorkspace(user, isDemoSession, authorizedFetch);
  const loans = workspace?.loans || [];
  const eligibleLoans = loans.filter((loan) => ["APPROVED", "ACTIVE"].includes(loan.status));
  const choices = eligibleLoans.length ? eligibleLoans : loans;
  const [selectedId, setSelectedId] = useState("");
  const [annualRate, setAnnualRate] = useState("13.5");
  const [page, setPage] = useState(0);
  const selectedLoan = choices.find((loan) => loan.id === selectedId) || choices[0] || null;
  const principal = selectedLoan ? numberValue(selectedLoan.approvedAmount, selectedLoan.requestedAmount) : 0;
  const tenure = selectedLoan ? Math.max(1, Number(selectedLoan.tenureMonths || 12)) : 12;
  const rate = Math.max(0, Math.min(36, Number(annualRate) || 0));
  const emi = principal > 0 ? calculateEmi(principal, rate, tenure) : 0;
  const totalPayable = emi * tenure;
  const totalInterest = totalPayable - principal;
  const schedule = useMemo(() => {
    if (!selectedLoan || !emi) return [] as RepaymentEntry[];
    const stored = workspace?.repayments.filter((entry) => entry.loanId === selectedLoan.id) || [];
    const start = new Date(selectedLoan.applicationDate || Date.now());
    return Array.from({ length: tenure }, (_, index) => {
      const existing = stored.find((entry) => entry.installment === index + 1);
      const dueDate = addMonths(start, index + 1).toISOString();
      return existing || {
        id: `${selectedLoan.id}-inst-${index + 1}`,
        loanId: selectedLoan.id,
        installment: index + 1,
        dueDate,
        amount: Math.round(emi),
        status: "UPCOMING" as const,
      };
    });
  }, [selectedLoan, emi, tenure, workspace?.repayments]);
  const pageSize = 6;
  const pageCount = Math.max(1, Math.ceil(schedule.length / pageSize));
  const visibleSchedule = schedule.slice(page * pageSize, page * pageSize + pageSize);
  const paidCount = schedule.filter((entry) => entry.status === "PAID").length;

  const togglePayment = (entry: RepaymentEntry) => {
    update((current) => {
      const exists = current.repayments.some((item) => item.id === entry.id);
      const nextEntry: RepaymentEntry = entry.status === "PAID"
        ? { ...entry, status: "UPCOMING", paidAt: undefined }
        : { ...entry, status: "PAID", paidAt: new Date().toISOString() };
      return {
        ...current,
        repayments: exists
          ? current.repayments.map((item) => item.id === entry.id ? nextEntry : item)
          : [...current.repayments, nextEntry],
      };
    });
  };

  return (
    <div className="space-y-7">
      <section><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#9A742F]">Cash-flow planning</p><h1 className="mt-3 text-[28px] font-semibold tracking-[-1px]">Repayment planner</h1><p className="mt-2 text-[11px] text-[#788294]">Estimate monthly instalments and keep a personal checklist of payment dates.</p></section>

      <section className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <article className="border border-[#E8E2D8] bg-white p-5 sm:p-7"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center bg-[#F4EFE3] text-[#98732D]"><WalletCards size={18}/></span><div><h2 className="text-[13px] font-semibold">Build your repayment estimate</h2><p className="mt-1 text-[9px] text-[#9299A5]">Choose an approved request or explore a scenario.</p></div></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="text-[9px] font-semibold text-[#657084] sm:col-span-2">Loan application<select value={selectedLoan?.id || ""} onChange={(event) => { setSelectedId(event.target.value); setPage(0); }} className="mt-2 h-11 w-full border border-[#E8E2D8] bg-white px-3 text-[10px] outline-none focus:border-[#C5A65E]"><option value="" disabled>Select an application</option>{choices.map((loan) => <option key={loan.id} value={loan.id}>{loan.loanNumber || loan.id} · {loan.product?.name || "Business loan"}</option>)}</select></label>
            <label className="text-[9px] font-semibold text-[#657084]">Principal amount (₹)<input readOnly value={principal.toLocaleString("en-IN")} className="mt-2 h-11 w-full border border-[#E8E2D8] bg-[#F7F5F0] px-3 text-[11px] font-semibold text-[#101C32]"/></label>
            <label className="text-[9px] font-semibold text-[#657084]">Annual interest rate (%)<input type="number" min="0" max="36" step="0.1" value={annualRate} onChange={(event) => setAnnualRate(event.target.value)} className="mt-2 h-11 w-full border border-[#E8E2D8] px-3 text-[11px] outline-none focus:border-[#C5A65E]"/></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEAE3] pt-4"><p className="text-[9px] text-[#9299A5]">Tenure: <strong className="text-[#101C32]">{tenure} months</strong></p><button type="button" onClick={() => { setAnnualRate("13.5"); setPage(0); }} className="text-[9px] font-bold text-[#9A742F]">Reset assumptions</button></div>
        </article>
        <aside className="bg-[#101C32] p-5 text-white"><p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#D8BD7B]">Estimated monthly EMI</p><p className="mt-3 text-[32px] font-semibold tracking-[-1px]">{money(emi)}</p><p className="mt-2 text-[9px] text-[#C5CBD5]">Based on the selected principal, tenure and annual rate.</p><div className="mt-6 space-y-3 border-t border-white/15 pt-4"><div className="flex justify-between text-[9px]"><span className="text-[#C5CBD5]">Total interest</span><strong>{money(totalInterest)}</strong></div><div className="flex justify-between text-[9px]"><span className="text-[#C5CBD5]">Total payable</span><strong>{money(totalPayable)}</strong></div><div className="flex justify-between text-[9px]"><span className="text-[#C5CBD5]">Annual rate</span><strong>{rate.toFixed(1)}%</strong></div></div></aside>
      </section>

      <section className="border border-[#E8E2D8] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEAE3] px-5 py-4"><div><h2 className="text-[12px] font-semibold">Monthly payment checklist</h2><p className="mt-1 text-[9px] text-[#9299A5]">{paidCount} of {schedule.length} instalments marked complete</p></div><span className="inline-flex items-center gap-1 border border-[#E8E2D8] px-3 py-2 text-[8px] font-semibold text-[#657084]"><CalendarClock size={12}/> Personal tracker</span></div>
        {selectedLoan ? <>
          <div className="grid gap-3 border-b border-[#EEEAE3] p-4 sm:grid-cols-3"><div className="bg-[#F8F6F1] p-3"><p className="text-[8px] text-[#9299A5]">Next instalment</p><p className="mt-1 text-[13px] font-semibold">{money(schedule.find((entry) => entry.status === "UPCOMING")?.amount || emi)}</p></div><div className="bg-[#F8F6F1] p-3"><p className="text-[8px] text-[#9299A5]">Completed</p><p className="mt-1 text-[13px] font-semibold">{paidCount}</p></div><div className="bg-[#F8F6F1] p-3"><p className="text-[8px] text-[#9299A5]">Remaining</p><p className="mt-1 text-[13px] font-semibold">{schedule.length - paidCount}</p></div></div>
          <div className="divide-y divide-[#F0ECE5]">{visibleSchedule.map((entry) => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="flex items-center gap-3"><span className={`grid h-9 w-9 place-items-center ${entry.status === "PAID" ? "bg-[#EAF3EC] text-[#397653]" : "bg-[#F4EFE3] text-[#98732D]"}`}>{entry.status === "PAID" ? <CheckCircle2 size={16}/> : <CalendarClock size={16}/>}</span><div><p className="text-[10px] font-semibold">Instalment {String(entry.installment).padStart(2, "0")}</p><p className="mt-1 text-[8px] text-[#9299A5]">Due {new Date(entry.dueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}{entry.paidAt ? ` · Marked ${new Date(entry.paidAt).toLocaleDateString("en-IN")}` : ""}</p></div></div><div className="flex items-center gap-3"><strong className="text-[11px]">{money(entry.amount)}</strong><button onClick={() => togglePayment(entry)} className={`border px-3 py-2 text-[8px] font-bold ${entry.status === "PAID" ? "border-[#E8E2D8] text-[#657084]" : "border-[#C9DDCF] bg-[#F1F7F2] text-[#276447]"}`}>{entry.status === "PAID" ? "Undo" : "Mark paid"}</button></div></div>)}
            {!schedule.length && <div className="px-5 py-12 text-center text-[9px] text-[#9299A5]">Select a loan to generate a payment schedule.</div>}
          </div>
          {pageCount > 1 && <div className="flex items-center justify-between border-t border-[#EEEAE3] px-5 py-3"><span className="text-[8px] text-[#9299A5]">Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, schedule.length)} of {schedule.length}</span><div className="flex gap-2"><button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="border border-[#E8E2D8] px-3 py-2 text-[8px] disabled:opacity-40">Previous</button><button disabled={page >= pageCount - 1} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} className="border border-[#E8E2D8] px-3 py-2 text-[8px] disabled:opacity-40">Next</button></div></div>}
        </> : <div className="px-5 py-14 text-center"><ArrowDownRight size={22} className="mx-auto text-[#B2A88F]"/><p className="mt-3 text-[11px] font-semibold">No loan applications to plan yet</p><p className="mt-1 text-[9px] text-[#9299A5]">Submit a funding request to start estimating your monthly commitments.</p></div>}
      </section>
      <p className="flex items-start gap-2 border-l-2 border-[#C5A65E] bg-[#F1EBDD] p-4 text-[9px] leading-5 text-[#776747]"><CircleHelp size={13} className="mt-0.5 shrink-0"/>This is a planning estimate using the rate you enter. Marking an instalment complete updates only your personal checklist; it does not process or confirm a bank payment. Final interest, dates and amounts come from your lender's agreement.</p>
    </div>
  );
}

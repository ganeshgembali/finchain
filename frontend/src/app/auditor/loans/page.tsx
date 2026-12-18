
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  Files,
  Eye,
  ChevronRight,
  Filter,
  Info,
} from "lucide-react";

const demoLoans = [
  { id: "DEMO-LOAN-001", borrower: "Sample Business A", purpose: "Working capital", amount: "₹1,00,000", status: "Under review", date: "15 Dec 2026" },
  { id: "DEMO-LOAN-002", borrower: "Sample Business B", purpose: "Equipment purchase", amount: "₹2,50,000", status: "Disbursed", date: "12 Dec 2026" },
  { id: "DEMO-LOAN-003", borrower: "Sample Business C", purpose: "Inventory", amount: "₹75,000", status: "Submitted", date: "09 Dec 2026" },
];

export default function AuditorLoansPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");

  const filtered = useMemo(() => demoLoans.filter((loan) => {
    const matchesQuery = `${loan.id} ${loan.borrower} ${loan.purpose}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "All" || loan.status === status;
    return matchesQuery && matchesStatus;
  }), [query, status]);

  return (
    <main className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">Audit workspace</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">Loan <span className="text-[#C59B43]">Records</span></h1>
          <p className="mt-2 text-sm text-[#7B8492]">Browse loan records and inspect their audit evidence.</p>
        </div>
        <span className="w-fit rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-2 text-[10px] font-semibold text-[#92713A]">DEMO RECORDS</span>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
        <Info size={17} className="mt-0.5 text-[#A47C35]" />
        <p className="text-xs leading-5 text-[#776747]">These sample loan records are for interface demonstration only. Replace them with records returned by an authorised auditor API. The auditor cannot approve or reject loans.</p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        {[
          ["Displayed records", String(filtered.length)],
          ["Source", "Demo data"],
          ["Auditor permissions", "Read only"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#E8E0D5] bg-white p-5">
            <p className="text-xs text-[#9299A5]">{label}</p>
            <p className="mt-3 text-xl font-semibold text-[#17243B]">{value}</p>
          </div>
        ))}
      </div>

      <section className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-5 md:p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#17243B]">Loan register</h2>
            <p className="mt-1 text-xs text-[#9299A5]">Search and inspect loan records</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A6B0]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search loan records..." className="w-full rounded-xl border border-[#E5DED2] bg-[#FFFEFC] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#C59B43] sm:w-[240px]" />
            </div>
            <div className="relative">
              <Filter size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9299A5]" />
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full appearance-none rounded-xl border border-[#E5DED2] bg-[#FFFEFC] py-3 pl-9 pr-8 text-sm outline-none focus:border-[#C59B43] sm:w-[180px]">
                <option>All</option>
                <option>Submitted</option>
                <option>Under review</option>
                <option>Disbursed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-[#EEE9E1] bg-[#FAF8F4] text-[10px] uppercase tracking-[1.2px] text-[#969184]">
                <th className="px-4 py-4 font-semibold">Loan reference</th>
                <th className="px-4 py-4 font-semibold">Borrower</th>
                <th className="px-4 py-4 font-semibold">Purpose</th>
                <th className="px-4 py-4 font-semibold">Amount</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Submitted</th>
                <th className="px-4 py-4 font-semibold">View</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((loan) => (
                <tr key={loan.id} className="border-b border-[#F0ECE5] text-xs last:border-0 hover:bg-[#FEFDFB]">
                  <td className="px-4 py-5 font-semibold text-[#344057]">{loan.id}</td>
                  <td className="px-4 py-5 text-[#586275]">{loan.borrower}</td>
                  <td className="px-4 py-5 text-[#586275]">{loan.purpose}</td>
                  <td className="px-4 py-5 font-semibold text-[#344057]">{loan.amount}</td>
                  <td className="px-4 py-5">
                    <span className="rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] font-medium text-[#92713A]">{loan.status}</span>
                  </td>
                  <td className="px-4 py-5 text-[#9299A5]">{loan.date}</td>
                  <td className="px-4 py-5">
                    <Link href={`/auditor/loans/${loan.id}`} className="inline-flex items-center gap-1.5 font-semibold text-[#9B783A] hover:text-[#735B35]">
                      <Eye size={15} /> Inspect <ChevronRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-[#9299A5]">No matching loan records found.</div>
          )}
        </div>
      </section>
    </main>
  );
}

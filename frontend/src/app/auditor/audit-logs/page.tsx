
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  ClipboardList,
  Clock3,
  Info,
  Filter,
  FileSearch,
} from "lucide-react";

const demoEvents = [
  { id: "DEMO-EVT-001", action: "Loan application submitted", actor: "Borrower", loan: "DEMO-LOAN-001", date: "15 Dec 2026", type: "Application" },
  { id: "DEMO-EVT-002", action: "Supporting document added", actor: "Borrower", loan: "DEMO-LOAN-001", date: "15 Dec 2026", type: "Document" },
  { id: "DEMO-EVT-003", action: "Application marked for review", actor: "System", loan: "DEMO-LOAN-002", date: "12 Dec 2026", type: "Review" },
  { id: "DEMO-EVT-004", action: "Disbursement event recorded", actor: "Lender", loan: "DEMO-LOAN-002", date: "12 Dec 2026", type: "Disbursement" },
];

export default function AuditLogsPage() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");

  const filtered = useMemo(() => demoEvents.filter((event) => {
    const matches = `${event.id} ${event.action} ${event.actor} ${event.loan}`.toLowerCase().includes(query.toLowerCase());
    return matches && (type === "All" || event.type === type);
  }), [query, type]);

  return (
    <main className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">Audit evidence</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">Audit <span className="text-[#C59B43]">Logs</span></h1>
        <p className="mt-2 text-sm text-[#7B8492]">Inspect recorded activity across loan workflows.</p>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
        <Info size={17} className="mt-0.5 shrink-0 text-[#A47C35]" />
        <p className="text-xs leading-5 text-[#776747]">
          <strong className="text-[#6E542B]">Demo events.</strong> These example entries are not actual blockchain events or production audit records. Connect the audit events API to display authoritative records.
        </p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        {[
          ["Displayed events", String(filtered.length)],
          ["Event source", "Demo records"],
          ["Event integrity", "Not checked"],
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
            <h2 className="text-lg font-semibold text-[#17243B]">Event register</h2>
            <p className="mt-1 text-xs text-[#9299A5]">Search and filter recorded events</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A6B0]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events..." className="w-full rounded-xl border border-[#E5DED2] bg-[#FFFEFC] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#C59B43] sm:w-[240px]" />
            </div>
            <div className="relative">
              <Filter size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9299A5]" />
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full appearance-none rounded-xl border border-[#E5DED2] bg-[#FFFEFC] py-3 pl-9 pr-8 text-sm outline-none focus:border-[#C59B43] sm:w-[180px]">
                <option>All</option>
                <option>Application</option>
                <option>Document</option>
                <option>Review</option>
                <option>Disbursement</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {filtered.map((event) => (
            <div key={event.id} className="flex flex-col gap-3 rounded-xl border border-[#EEE9E1] bg-[#FFFEFC] p-4 sm:flex-row sm:items-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]">
                <ClipboardList size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#344057]">{event.action}</p>
                <p className="mt-1 text-xs text-[#9299A5]">{event.id} · {event.loan}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#7B8492] sm:justify-end">
                <span className="rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] text-[#92713A]">{event.type}</span>
                <span>{event.actor}</span>
                <span className="flex items-center gap-1"><Clock3 size={13} /> {event.date}</span>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-12 text-center">
              <FileSearch size={26} className="mx-auto text-[#B5A88F]" />
              <p className="mt-3 text-sm text-[#9299A5]">No matching events found.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

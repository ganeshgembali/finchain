
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  ArrowLeftRight,
  Info,
  Clock3,
  ExternalLink,
  Filter,
} from "lucide-react";

const demoTransactions = [
  {
    id: "DEMO-TXN-001",
    loan: "DEMO-LOAN-002",
    event: "Disbursement event recorded",
    actor: "Lender",
    date: "12 Dec 2026",
    status: "Demo record",
  },
  {
    id: "DEMO-TXN-002",
    loan: "DEMO-LOAN-002",
    event: "Repayment event recorded",
    actor: "Borrower",
    date: "14 Dec 2026",
    status: "Demo record",
  },
  {
    id: "DEMO-TXN-003",
    loan: "DEMO-LOAN-001",
    event: "Application event recorded",
    actor: "Borrower",
    date: "15 Dec 2026",
    status: "Demo record",
  },
];

export default function TransactionsPage() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<(typeof demoTransactions)[number] | null>(null);

  const filtered = useMemo(
    () =>
      demoTransactions.filter((item) =>
        `${item.id} ${item.loan} ${item.event} ${item.actor}`
          .toLowerCase()
          .includes(query.toLowerCase())
      ),
    [query]
  );

  return (
    <main className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">Recorded financial activity</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">Transaction <span className="text-[#C59B43]">Records</span></h1>
        <p className="mt-2 text-sm text-[#7B8492]">Inspect transaction-related events recorded in the audit history.</p>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
        <Info size={17} className="mt-0.5 shrink-0 text-[#A47C35]" />
        <p className="text-xs leading-5 text-[#776747]">
          <strong className="text-[#6E542B]">Demo records only.</strong> These entries are illustrative and do not represent actual blockchain transactions, payment confirmations, transaction hashes or fund movements.
        </p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        {[
          ["Visible event records", String(filtered.length)],
          ["Data source", "Demo audit events"],
          ["Transaction proof", "Not connected"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#E8E0D5] bg-white p-5">
            <p className="text-xs text-[#9299A5]">{label}</p>
            <p className="mt-3 text-xl font-semibold text-[#17243B]">{value}</p>
          </div>
        ))}
      </div>

      <section className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-5 md:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#17243B]">Transaction event register</h2>
            <p className="mt-1 text-xs text-[#9299A5]">Search event records and inspect their details</p>
          </div>
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A6B0]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search transactions..." className="w-full rounded-xl border border-[#E5DED2] bg-[#FFFEFC] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#C59B43] sm:w-[260px]" />
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {filtered.map((item) => (
            <button key={item.id} onClick={() => setSelected(item)} className="flex w-full flex-col gap-3 rounded-xl border border-[#EEE9E1] bg-[#FFFEFC] p-4 text-left transition hover:border-[#CDB98F] sm:flex-row sm:items-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]">
                <ArrowLeftRight size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#344057]">{item.event}</p>
                <p className="mt-1 text-xs text-[#9299A5]">{item.id} · {item.loan}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#7B8492]">
                <span>{item.actor}</span>
                <span className="flex items-center gap-1"><Clock3 size={13} /> {item.date}</span>
                <span className="rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] text-[#92713A]">{item.status}</span>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-[#9299A5]">No matching transaction events found.</div>
          )}
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B162C]/50 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md rounded-2xl border border-[#E8E0D5] bg-[#FFFEFC] p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#17243B]">Event details</h2>
              <button onClick={() => setSelected(null)} className="text-xs text-[#9B783A]">Close</button>
            </div>
            <div className="mt-5 space-y-4 rounded-xl border border-[#EEE9E1] bg-[#FAF8F4] p-4">
              {[
                ["Event reference", selected.id],
                ["Loan reference", selected.loan],
                ["Event", selected.event],
                ["Actor", selected.actor],
                ["Date", selected.date],
                ["Source", "Demo data"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 text-xs">
                  <span className="text-[#9299A5]">{label}</span>
                  <span className="break-all text-right font-medium text-[#344057]">{value}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-5 text-[#9299A5]">A real transaction hash, blockchain explorer link and confirmation status must be obtained from the backend event record.</p>
          </div>
        </div>
      )}
    </main>
  );
}

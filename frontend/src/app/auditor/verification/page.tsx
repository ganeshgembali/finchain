
"use client";

import { useState } from "react";
import {
  ShieldCheck,
  Fingerprint,
  Search,
  AlertTriangle,
  Info,
  LockKeyhole,
  FileCheck2,
  Clock3,
} from "lucide-react";

export default function VerificationPage() {
  const [loanId, setLoanId] = useState("");
  const [message, setMessage] = useState("");

  function handleLookup() {
    if (!loanId.trim()) {
      setMessage("Enter a loan reference to prepare a verification lookup.");
      return;
    }
    setMessage(
      "Demo mode: no integrity check was performed. Connect GET /audit/:loanId/verify to retrieve the actual backend result."
    );
  }

  return (
    <main className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">Integrity and evidence</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">Audit <span className="text-[#C59B43]">Verification</span></h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-[#7B8492]">Inspect the integrity verification result returned by the audit service for a selected loan.</p>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#A47C35]" />
        <p className="text-xs leading-5 text-[#776747]">
          <strong className="text-[#6E542B]">Verification not connected.</strong> This interface does not calculate hashes, inspect a blockchain, or determine whether records have been tampered with. Only display a verified result after receiving it from the backend.
        </p>
      </div>

      <section className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><Fingerprint size={22} /></div>
          <div>
            <h2 className="text-lg font-semibold text-[#17243B]">Verify loan audit integrity</h2>
            <p className="mt-1 text-xs text-[#9299A5]">Enter the loan reference to prepare a backend lookup.</p>
          </div>
        </div>

        <div className="mt-6 max-w-2xl">
          <label className="text-xs font-semibold text-[#586275]">Loan reference</label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input value={loanId} onChange={(e) => setLoanId(e.target.value)} placeholder="Enter loan ID..." className="min-w-0 flex-1 rounded-xl border border-[#E5DED2] bg-[#FFFEFC] px-4 py-3 text-sm outline-none focus:border-[#C59B43]" />
            <button onClick={handleLookup} className="flex items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#172B4B]">
              <Search size={16} /> Prepare lookup
            </button>
          </div>
          {message && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] p-3 text-xs leading-5 text-[#80683C]">
              <Info size={15} className="mt-0.5 shrink-0" />
              {message}
            </div>
          )}
        </div>
      </section>

      <section className="mt-7 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-[#17243B]">Integrity result</h2>
            <ShieldCheck size={21} className="text-[#A1844D]" />
          </div>
          <div className="mt-6 rounded-xl border border-dashed border-[#D9CFBF] bg-[#FCFAF6] px-5 py-10 text-center">
            <LockKeyhole size={29} className="mx-auto text-[#B5A88F]" />
            <p className="mt-3 text-sm font-semibold text-[#344057]">No verification result available</p>
            <p className="mt-1 text-xs leading-5 text-[#9299A5]">The audit verification endpoint has not been connected.</p>
          </div>
          <p className="mt-4 text-[11px] leading-5 text-[#9299A5]">Do not show a green verified badge until the backend returns a successful integrity result.</p>
        </div>

        <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <h2 className="font-semibold text-[#17243B]">Evidence to review</h2>
          <p className="mt-1 text-xs text-[#9299A5]">Information the audit service may provide</p>
          <div className="mt-6 space-y-5">
            {[
              { title: "Audit event history", detail: "Chronological events associated with the loan", icon: Clock3 },
              { title: "Record integrity result", detail: "Verification result returned by the backend", icon: FileCheck2 },
              { title: "Transaction references", detail: "Recorded transaction identifiers, if available", icon: Fingerprint },
              { title: "Verification timestamp", detail: "Time of the latest integrity check", icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="rounded-xl bg-[#F5EFE3] p-2.5 text-[#9B783A]"><Icon size={17} /></div>
                  <div>
                    <p className="text-sm font-semibold text-[#344057]">{item.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#9299A5]">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mt-7 rounded-2xl bg-[#0B162C] p-6 text-white md:p-7">
        <div className="flex items-center gap-3 text-[#D7B66E]">
          <ShieldCheck size={21} />
          <p className="text-[10px] font-semibold uppercase tracking-[2px]">Auditor principle</p>
        </div>
        <h2 className="mt-4 text-xl font-semibold">Evidence first. Conclusions second.</h2>
        <p className="mt-2 max-w-2xl text-xs leading-6 text-[#C2C9D4]">
          An auditor should inspect the evidence and report discrepancies. The system must preserve the original verification response and its source rather than manufacture a result in the frontend.
        </p>
      </div>
    </main>
  );
}

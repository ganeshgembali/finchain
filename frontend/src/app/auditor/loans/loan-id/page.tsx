
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Files,
  UserRound,
  Wallet,
  ClipboardList,
  ShieldCheck,
  Info,
  Clock3,
  FileText,
} from "lucide-react";

export default function LoanAuditDetailPage() {
  const params = useParams<{ loanId: string }>();
  const loanId = params.loanId;

  return (
    <main className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
      <Link href="/auditor/loans" className="inline-flex items-center gap-2 text-xs font-semibold text-[#9B783A] hover:text-[#735B35]">
        <ArrowLeft size={15} /> Back to loan records
      </Link>

      <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">Loan audit record</p>
          <h1 className="break-all text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">
            Loan <span className="text-[#C59B43]">details</span>
          </h1>
          <p className="mt-2 text-sm text-[#7B8492]">Reference: {loanId}</p>
        </div>
        <span className="w-fit rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-2 text-[10px] font-semibold text-[#92713A]">DEMO RECORD</span>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
        <Info size={17} className="mt-0.5 shrink-0 text-[#A47C35]" />
        <p className="text-xs leading-5 text-[#776747]">This is a demonstration detail view. Connect it to the loan detail and audit timeline APIs before displaying real borrower information or transaction evidence.</p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Loan reference", value: loanId, icon: Files },
          { label: "Borrower", value: "Sample borrower", icon: UserRound },
          { label: "Loan amount", value: "Not connected", icon: Wallet },
          { label: "Record status", value: "Demo only", icon: Clock3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-[#E8E0D5] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#9299A5]">{item.label}</p>
                <Icon size={18} className="text-[#A1844D]" />
              </div>
              <p className="mt-4 break-all text-lg font-semibold text-[#17243B]">{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-7 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><UserRound size={20} /></div>
            <div>
              <h2 className="font-semibold text-[#17243B]">Borrower information</h2>
              <p className="mt-1 text-xs text-[#9299A5]">Identity data returned by authorised APIs</p>
            </div>
          </div>
          <div className="mt-5 divide-y divide-[#F0ECE5]">
            {[
              ["Borrower name", "Not connected"],
              ["Business identity", "Not connected"],
              ["Identity verification", "Not available"],
              ["Business documents", "Not available"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-4 text-xs">
                <span className="text-[#9299A5]">{label}</span>
                <span className="text-right font-medium text-[#344057]">{value}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><Wallet size={20} /></div>
            <div>
              <h2 className="font-semibold text-[#17243B]">Loan information</h2>
              <p className="mt-1 text-xs text-[#9299A5]">Loan and disbursement records</p>
            </div>
          </div>
          <div className="mt-5 divide-y divide-[#F0ECE5]">
            {[
              ["Loan purpose", "Not connected"],
              ["Requested amount", "Not connected"],
              ["Approved amount", "Not connected"],
              ["Disbursement status", "Not connected"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-4 text-xs">
                <span className="text-[#9299A5]">{label}</span>
                <span className="text-right font-medium text-[#344057]">{value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#17243B]">Audit timeline</h2>
            <p className="mt-1 text-xs text-[#9299A5]">Events associated with this loan</p>
          </div>
          <ClipboardList size={22} className="text-[#A1844D]" />
        </div>
        <div className="mt-6 rounded-xl border border-dashed border-[#D9CFBF] bg-[#FCFAF6] px-5 py-12 text-center">
          <Clock3 size={27} className="mx-auto text-[#B5A88F]" />
          <p className="mt-3 text-sm font-semibold text-[#344057]">No audit timeline connected</p>
          <p className="mt-1 text-xs text-[#9299A5]">The backend will supply chronological audit events for this loan.</p>
          <Link href="/auditor/audit-logs" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#9B783A]">
            Open audit logs
          </Link>
        </div>
      </section>

      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <Link href="/auditor/verification" className="flex items-center justify-between rounded-2xl border border-[#E8E0D5] bg-white p-5 hover:border-[#CDB98F]">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-[#9B783A]" size={20} />
            <div>
              <p className="text-sm font-semibold text-[#344057]">Integrity verification</p>
              <p className="mt-1 text-xs text-[#9299A5]">Inspect verification evidence</p>
            </div>
          </div>
          <FileText size={17} className="text-[#9299A5]" />
        </Link>
        <Link href="/auditor/transactions" className="flex items-center justify-between rounded-2xl border border-[#E8E0D5] bg-white p-5 hover:border-[#CDB98F]">
          <div className="flex items-center gap-3">
            <Files className="text-[#9B783A]" size={20} />
            <div>
              <p className="text-sm font-semibold text-[#344057]">Transaction records</p>
              <p className="mt-1 text-xs text-[#9299A5]">Inspect recorded events</p>
            </div>
          </div>
          <FileText size={17} className="text-[#9299A5]" />
        </Link>
      </div>
    </main>
  );
}

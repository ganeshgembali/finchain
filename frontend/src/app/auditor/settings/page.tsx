
"use client";

import Link from "next/link";
import {
  UserRound,
  ShieldCheck,
  Bell,
  LockKeyhole,
  Settings,
  Info,
  ChevronRight,
  LogOut,
} from "lucide-react";

export default function AuditorSettingsPage() {
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-8 md:px-9 md:py-10">
      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">Workspace preferences</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">Auditor <span className="text-[#C59B43]">Settings</span></h1>
        <p className="mt-2 text-sm text-[#7B8492]">Review your auditor profile and workspace access information.</p>
      </div>

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
        <Info size={17} className="mt-0.5 shrink-0 text-[#A47C35]" />
        <p className="text-xs leading-5 text-[#776747]">
          <strong className="text-[#6E542B]">Demo settings.</strong> Account information and permissions are illustrative. Actual access control must be managed by the backend.
        </p>
      </div>

      <section className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E8DFD0] text-lg font-bold text-[#735B35]">AU</div>
          <div>
            <h2 className="text-lg font-semibold text-[#17243B]">Auditor Account</h2>
            <p className="mt-1 text-xs text-[#9299A5]">Read-only workspace profile</p>
          </div>
          <span className="ml-auto rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] font-semibold text-[#92713A]">AUDITOR</span>
        </div>

        <div className="mt-6 grid gap-5 border-t border-[#EEE9E1] pt-6 sm:grid-cols-2">
          {[
            ["Display name", "Auditor Account"],
            ["Account role", "Auditor"],
            ["Access level", "Read only"],
            ["Authentication", "Backend integration required"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-[#9299A5]">{label}</p>
              <p className="mt-2 text-sm font-semibold text-[#344057]">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-7 space-y-4">
        <section className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#F5EFE3] p-2.5 text-[#9B783A]"><UserRound size={19} /></div>
            <div>
              <h3 className="text-sm font-semibold text-[#344057]">Account information</h3>
              <p className="mt-1 text-xs text-[#9299A5]">Profile details and account identity</p>
            </div>
            <ChevronRight size={17} className="ml-auto text-[#B0A58F]" />
          </div>
        </section>

        <section className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#F5EFE3] p-2.5 text-[#9B783A]"><ShieldCheck size={19} /></div>
            <div>
              <h3 className="text-sm font-semibold text-[#344057]">Role and permissions</h3>
              <p className="mt-1 text-xs text-[#9299A5]">Auditor permissions are read-only</p>
            </div>
            <span className="ml-auto text-[10px] font-semibold text-[#26734E]">READ ONLY</span>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#F5EFE3] p-2.5 text-[#9B783A]"><Bell size={19} /></div>
            <div>
              <h3 className="text-sm font-semibold text-[#344057]">Notifications</h3>
              <p className="mt-1 text-xs text-[#9299A5]">Audit alerts and system notifications</p>
            </div>
            <span className="ml-auto text-[10px] text-[#9299A5]">Not connected</span>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#F5EFE3] p-2.5 text-[#9B783A]"><LockKeyhole size={19} /></div>
            <div>
              <h3 className="text-sm font-semibold text-[#344057]">Security and authentication</h3>
              <p className="mt-1 text-xs text-[#9299A5]">Authentication and session controls</p>
            </div>
            <span className="ml-auto text-[10px] text-[#9299A5]">Backend required</span>
          </div>
        </section>
      </div>

      <div className="mt-7 rounded-2xl bg-[#0B162C] p-6 text-white">
        <div className="flex items-center gap-3 text-[#D7B66E]">
          <Settings size={20} />
          <p className="text-[10px] font-semibold uppercase tracking-[2px]">Auditor access policy</p>
        </div>
        <h2 className="mt-4 text-xl font-semibold">Independent oversight</h2>
        <p className="mt-2 max-w-2xl text-xs leading-6 text-[#C2C9D4]">
          Auditor accounts can inspect loan records, audit logs, transaction events and integrity verification results. They cannot modify borrower records, make lending decisions or trigger fund disbursement.
        </p>
      </div>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/auditor" className="rounded-xl bg-[#0B162C] px-5 py-3 text-xs font-semibold text-white hover:bg-[#172B4B]">
          Back to dashboard
        </Link>
        <Link href="/auditor/audit-logs" className="rounded-xl border border-[#E5DED2] bg-white px-5 py-3 text-xs font-semibold text-[#586275] hover:border-[#C59B43]">
          View audit logs
        </Link>
      </div>

      <footer className="mt-10 border-t border-[#E5DED2] py-6 text-[11px] text-[#9AA0A9]">
        © 2026 UdyamFlow. Auditor workspace · Read-only access.
      </footer>
    </main>
  );
}

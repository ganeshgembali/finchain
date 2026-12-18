
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  FileText,
  Wallet,
  CreditCard,
  ShieldCheck,
  FolderOpen,
  Settings,
  Bell,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  LockKeyhole,
  Fingerprint,
  BadgeCheck,
  Building2,
  CalendarDays,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Share2,
  Menu,
  X,
  Info,
  Globe,
  UserRound,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", href: "/borrower", icon: LayoutDashboard },
  { label: "My Applications", href: "/borrower/applications/new", icon: FileText },
  { label: "My Loans", href: "/borrower/loans", icon: Wallet },
  { label: "Repayments", href: "/borrower/repayments", icon: CreditCard },
  { label: "Documents", href: "/borrower/documents", icon: FolderOpen },
  { label: "Trust Passport", href: "/borrower/passport", icon: ShieldCheck, active: true },
];

export default function PassportPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharingEnabled, setSharingEnabled] = useState(false);

  // Demo-only placeholder. Replace with the public token returned by your backend.
  const demoPassportLink = "https://udyamflow.example/passport/demo";

  async function copyPassportLink() {
    try {
      await navigator.clipboard.writeText(demoPassportLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#17243B]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FFFEFC] transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
          <div className="flex h-[86px] items-center gap-3 border-b border-[#EDE7DD] px-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-[#D7B66E]">
              <ShieldCheck size={23} />
            </div>
            <div>
              <h1 className="text-[19px] font-bold tracking-tight text-[#0B162C]">UdyamFlow</h1>
              <p className="text-[10px] tracking-[2px] text-[#9A896A]">FINANCIAL TRUST</p>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="ml-auto p-2 lg:hidden" aria-label="Close menu">
              <X size={19} />
            </button>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A29A8C]">Workspace</p>
            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.label} href={item.href} onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] transition ${
                      item.active
                        ? "border border-[#E9DFC9] bg-[#F5EFE3] font-semibold text-[#17243B]"
                        : "text-[#737C8B] hover:bg-[#F8F5EF]"
                    }`}>
                    <Icon size={18} className={item.active ? "text-[#B28A3E]" : "text-[#9299A5]"} />
                    {item.label}
                    {item.active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C59B43]" />}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto p-5">
            <div className="rounded-2xl border border-[#E9E0D2] bg-[#F8F4EC] p-4">
              <ShieldCheck size={21} className="text-[#9B783A]" />
              <p className="mt-3 text-sm font-semibold text-[#17243B]">Your trust matters</p>
              <p className="mt-1 text-xs leading-5 text-[#7C8490]">Your financial identity should remain under your control.</p>
            </div>
            <Link href="/borrower/settings" className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#737C8B] hover:bg-[#F8F5EF]">
              <Settings size={18} /> Settings
            </Link>
            <div className="mt-3 flex items-center gap-3 border-t border-[#EDE7DD] pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DFD0] text-sm font-bold text-[#735B35]">KS</div>
              <div>
                <p className="text-sm font-semibold text-[#17243B]">Borrower Account</p>
                <p className="text-xs text-[#9299A5]">Business owner</p>
              </div>
              <ChevronDown size={16} className="ml-auto text-[#9299A5]" />
            </div>
          </div>
        </aside>

        {/* Main */}
        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md md:px-9">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenuOpen(true)} className="rounded-lg p-2 lg:hidden" aria-label="Open menu">
                <Menu size={21} />
              </button>
              <div>
                <p className="text-xs text-[#9299A5]">Borrower workspace / Trust Passport</p>
                <h2 className="mt-0.5 text-lg font-semibold text-[#17243B]">Trust Passport</h2>
              </div>
            </div>
            <div className="flex items-center gap-3 md:gap-5">
              <button className="relative rounded-full border border-[#E5DED2] bg-white p-2.5 text-[#697386]" aria-label="Notifications">
                <Bell size={17} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8DFD0] text-xs font-bold text-[#735B35]">KS</div>
                <span className="text-sm font-medium text-[#39445A]">My Account</span>
                <ChevronDown size={15} className="text-[#9299A5]" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
            {/* Heading */}
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">
                  <span className="h-px w-7 bg-[#C59B43]" /> Your financial identity
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">
                  Your Trust <span className="text-[#C59B43]">Passport</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#7B8492]">
                  A consolidated view of your business identity, financial activity and lending journey.
                </p>
              </div>
              <span className="flex w-fit items-center gap-2 rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#92713A]">
                <Info size={13} /> Demo preview
              </span>
            </div>

            {/* Notice */}
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
              <Info size={18} className="mt-0.5 shrink-0 text-[#A47C35]" />
              <p className="text-xs leading-5 text-[#776747]">
                <strong className="text-[#6E542B]">Demo environment.</strong> The profile and activity shown on this page are illustrative. A real passport, public token and verification status must be supplied by the backend.
              </p>
            </div>

            {/* Passport hero */}
            <div className="relative mt-7 overflow-hidden rounded-3xl bg-[#0B162C] p-7 text-white md:p-10">
              <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border border-[#C59B43]/20" />
              <div className="absolute -right-5 -top-14 h-64 w-64 rounded-full border border-[#C59B43]/20" />
              <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
                <div>
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#D7B66E]">
                    <Fingerprint size={16} /> UdyamFlow digital identity
                  </div>
                  <h2 className="mt-5 max-w-lg text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
                    Your business journey. <span className="text-[#D7B66E]">Your financial trust.</span>
                  </h2>
                  <p className="mt-4 max-w-lg text-sm leading-6 text-[#C2C9D4]">
                    Bring your verified identity, supporting documents and lending history together in one place.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button onClick={() => setSharingEnabled(!sharingEnabled)}
                      className="flex items-center gap-2 rounded-xl bg-[#C59B43] px-5 py-3 text-sm font-semibold text-[#17243B] transition hover:bg-[#D7B66E]">
                      <Share2 size={16} /> {sharingEnabled ? "Sharing enabled (demo)" : "Manage sharing"}
                    </button>
                    <Link href="/borrower/identity" className="flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-medium text-white hover:bg-white/10">
                      View identity <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-6 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#D7B66E]">Passport profile</span>
                    <ShieldCheck size={22} className="text-[#D7B66E]" />
                  </div>
                  <div className="mt-6 flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E8DFD0] text-lg font-bold text-[#735B35]">KS</div>
                    <div>
                      <p className="text-lg font-semibold">Borrower Account</p>
                      <p className="mt-1 text-xs text-[#B7C0CD]">Business owner</p>
                    </div>
                  </div>
                  <div className="mt-6 border-t border-white/15 pt-5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#B7C0CD]">Passport status</span>
                      <span className="font-medium text-[#E8D5A7]">Demo profile</span>
                    </div>
                    <div className="mt-4 flex justify-between text-xs">
                      <span className="text-[#B7C0CD]">Public verification</span>
                      <span className="font-medium text-[#E8D5A7]">Not connected</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Identity records", value: "02", note: "Illustrative profile data", icon: Fingerprint },
                { label: "Documents", value: "06", note: "Sample document records", icon: FileText },
                { label: "Loan applications", value: "01", note: "Sample application data", icon: Wallet },
                { label: "Repayment activity", value: "Demo", note: "Not a live credit record", icon: CreditCard },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl border border-[#E8E0D5] bg-white p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#818A98]">{item.label}</span>
                      <div className="rounded-xl bg-[#F3EFE8] p-2.5 text-[#9B783A]"><Icon size={18} /></div>
                    </div>
                    <p className="mt-4 text-2xl font-semibold text-[#17243B]">{item.value}</p>
                    <p className="mt-1 text-xs text-[#9299A5]">{item.note}</p>
                  </div>
                );
              })}
            </div>

            {/* Details grid */}
            <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-[#17243B]">Identity overview</h3>
                    <p className="mt-1 text-xs text-[#9299A5]">Basic borrower profile information</p>
                  </div>
                  <UserRound size={21} className="text-[#A1844D]" />
                </div>
                <div className="mt-6 divide-y divide-[#F0ECE5]">
                  {[
                    ["Profile name", "Borrower Account"],
                    ["Account type", "Individual borrower"],
                    ["Business name", "Not connected"],
                    ["Identity verification", "Awaiting backend integration"],
                    ["Passport identifier", "Not issued"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col justify-between gap-1 py-4 text-xs sm:flex-row sm:gap-4">
                      <span className="text-[#9299A5]">{label}</span>
                      <span className="font-medium text-[#344057]">{value}</span>
                    </div>
                  ))}
                </div>
                <Link href="/borrower/identity" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#9B783A] hover:text-[#735B35]">
                  Manage identity <ChevronRight size={15} />
                </Link>
              </div>

              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-[#17243B]">Trust components</h3>
                    <p className="mt-1 text-xs text-[#9299A5]">Information represented in your passport</p>
                  </div>
                  <BadgeCheck size={22} className="text-[#A1844D]" />
                </div>
                <div className="mt-6 space-y-5">
                  {[
                    { title: "Identity information", detail: "Borrower identity records", status: "Backend required", icon: UserRound },
                    { title: "Document records", detail: "Supporting business documents", status: "Demo records", icon: FileCheck2 },
                    { title: "Loan activity", detail: "Application and loan history", status: "Demo records", icon: Wallet },
                    { title: "Repayment history", detail: "Repayment timeline", status: "Backend required", icon: CalendarDays },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-3">
                        <div className="rounded-xl bg-[#F5EFE3] p-2.5 text-[#9B783A]"><Icon size={17} /></div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#344057]">{item.title}</p>
                          <p className="mt-1 text-xs text-[#9299A5]">{item.detail}</p>
                        </div>
                        <span className="text-right text-[10px] text-[#9B783A]">{item.status}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Share passport */}
            <div className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><Globe size={21} /></div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#17243B]">Share your Trust Passport</h3>
                    <p className="mt-1 max-w-xl text-xs leading-5 text-[#9299A5]">
                      A future public verification link can allow an authorised lender to check selected information.
                    </p>
                  </div>
                </div>
                <span className="w-fit rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] font-semibold text-[#92713A]">Not connected</span>
              </div>

              <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#EEE9E1] bg-[#FAF8F4] p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A29A8C]">Demo link — not a real verification URL</p>
                  <p className="mt-2 truncate text-sm text-[#6D7582]">{demoPassportLink}</p>
                </div>
                <button onClick={copyPassportLink} className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E5DED2] bg-white px-4 py-3 text-xs font-semibold text-[#344057] hover:border-[#C59B43]">
                  <Copy size={15} /> {copied ? "Copied" : "Copy demo link"}
                </button>
              </div>

              <div className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-[#9299A5]">
                <LockKeyhole size={14} className="mt-0.5 shrink-0" />
                Do not share identity documents or sensitive personal information through this demo link. A real sharing feature should use backend-issued, permission-controlled tokens.
              </div>
            </div>

            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[11px] text-[#9AA0A9] sm:flex-row">
              <p>© 2026 UdyamFlow. Built on trust and transparency.</p>
              <span className="flex items-center gap-1.5"><ShieldCheck size={13} /> Your financial identity</span>
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

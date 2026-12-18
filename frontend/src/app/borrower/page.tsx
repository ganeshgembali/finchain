
"use client";

import { useState, type ElementType } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  FilePlus2,
  Files,
  Wallet,
  ShieldCheck,
  Fingerprint,
  CreditCard,
  Settings,
  Bell,
  Search,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Clock3,
  CircleAlert,
  TrendingUp,
  Menu,
  X,
  LockKeyhole,
  Landmark,
  CalendarDays,
  CircleDollarSign,
  Activity,
  ClipboardList,
  LogOut,
} from "lucide-react";

const C = {
  navy: "#0B162C",
  navy2: "#132240",
  ivory: "#FCF9F4",
  ivory2: "#F4EFE6",
  gold: "#C59B43",
  goldSoft: "#E8D5A7",
  emerald: "#1B6B4A",
  muted: "#697386",
  border: "#E5DED2",
  white: "#FFFFFF",
};

const navigation = [
  { label: "Overview", href: "/borrower", icon: LayoutDashboard },
  { label: "New application", href: "/borrower/applications/new", icon: FilePlus2 },
  { label: "My applications", href: "/borrower/applications", icon: Files },
  { label: "Loan details", href: "/borrower/loans", icon: Wallet },
  { label: "Repayments", href: "/borrower/repayments", icon: CreditCard },
  { label: "Documents", href: "/borrower/documents", icon: ClipboardList },
  { label: "Trust passport", href: "/borrower/passport", icon: ShieldCheck },
  { label: "Identity verification", href: "/borrower/identity", icon: Fingerprint },
];

const demo = {
  applicationId: "UF-DEMO-3148",
  requested: 100000,
  disbursed: 50000,
  conditional: 50000,
  monthlyIncome: 40000,
  monthlyObligations: 20000,
  tenure: 6,
  status: "Under lender review",
  nextDue: "12 January 2027",
};

const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

type IconType = ElementType;

function Sidebar({
  mobileOpen,
  close,
}: {
  mobileOpen: boolean;
  close: () => void;
}) {
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={close}
          className="fixed inset-0 z-40 bg-[#0B162C]/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-[#E5DED2] bg-[#FCF9F4] px-6 py-6 transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/borrower" className="mb-12 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center bg-[#0B162C] text-[#E8D5A7]">
            <Landmark size={21} strokeWidth={1.6} />
          </div>
          <div>
            <p
              className="text-[20px] font-bold tracking-tight text-[#0B162C]"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Udyam<span className="text-[#C59B43]">Flow</span>
            </p>
            <p className="text-[9px] tracking-[1.5px] text-[#697386]">
              FINANCIAL TRUST NETWORK
            </p>
          </div>
        </Link>

        <div className="mb-4 flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#697386]">
            Borrower workspace
          </p>
          <button
            onClick={close}
            aria-label="Close menu"
            className="text-[#697386] lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          {navigation.map((item, index) => {
            const Icon = item.icon;
            const active = index === 0;

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={close}
                className={`flex items-center gap-3 border-l-2 px-3 py-3 text-[12px] transition ${
                  active
                    ? "border-[#C59B43] bg-[#F4EFE6] font-semibold text-[#0B162C]"
                    : "border-transparent text-[#697386] hover:bg-[#F4EFE6] hover:text-[#0B162C]"
                }`}
              >
                <Icon size={17} strokeWidth={1.7} />
                <span>{item.label}</span>
                {item.label === "New application" && (
                  <span className="ml-auto border border-[#E8D5A7] px-2 py-0.5 text-[8px] font-semibold tracking-wider text-[#94702B]">
                    NEW
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E5DED2] pt-5">
          <div className="mb-5 border border-[#E5DED2] bg-white p-4">
            <div className="mb-3 flex h-8 w-8 items-center justify-center bg-[#F4EFE6] text-[#94702B]">
              <LockKeyhole size={16} />
            </div>
            <p className="text-[12px] font-semibold text-[#0B162C]">
              Trust by design.
            </p>
            <p className="mt-1 text-[10px] leading-5 text-[#697386]">
              Identity, assessment and financial records built around
              transparency.
            </p>
            <Link
              href="/borrower/passport"
              className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
            >
              Explore passport <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center bg-[#0B162C] text-[11px] font-semibold text-[#E8D5A7]">
              SK
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-[#0B162C]">
                Borrower account
              </p>
              <p className="text-[9px] text-[#697386]">Personal workspace</p>
            </div>
            <Settings size={16} className="text-[#697386]" />
          </div>
        </div>
      </aside>
    </>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
      {children}
    </p>
  );
}

function Metric({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: IconType;
}) {
  return (
    <div className="border border-[#E5DED2] bg-white p-5 transition hover:border-[#C59B43]">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-medium text-[#697386]">{label}</p>
        <Icon size={18} strokeWidth={1.6} className="text-[#94702B]" />
      </div>
      <p
        className="mt-5 text-[25px] font-semibold tracking-tight text-[#0B162C]"
        style={{ fontFamily: "Sora, sans-serif" }}
      >
        {value}
      </p>
      <p className="mt-2 text-[10px] text-[#697386]">{note}</p>
    </div>
  );
}

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`border border-[#E5DED2] bg-white ${className}`}
    >
      {children}
    </section>
  );
}

export default function BorrowerDashboard() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const progress = (demo.disbursed / demo.requested) * 100;

  return (
    <div
      className="min-h-screen bg-[#FCF9F4] text-[#0B162C]"
      style={{ fontFamily: "DM Sans, sans-serif" }}
    >
      <Sidebar
        mobileOpen={mobileOpen}
        close={() => setMobileOpen(false)}
      />

      <main className="min-h-screen lg:pl-[258px]">
        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-sm sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="text-[#0B162C] lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-[9px] uppercase tracking-[1.7px] text-[#94702B]">
                Borrower workspace
              </p>
              <p className="mt-1 text-[12px] font-semibold text-[#0B162C]">
                Overview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <div className="hidden items-center gap-2 border-b border-[#D8D0C2] pb-1 sm:flex">
              <Search size={14} className="text-[#697386]" />
              <span className="text-[10px] text-[#697386]">
                Search workspace
              </span>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowNotifications((value) => !value)}
                aria-label="Notifications"
                className="relative text-[#0B162C]"
              >
                <Bell size={18} strokeWidth={1.7} />
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-[#FCF9F4] bg-[#C59B43]" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-10 z-50 w-[270px] border border-[#E5DED2] bg-white p-5 shadow-lg">
                  <p className="text-[12px] font-semibold text-[#0B162C]">
                    Notifications
                  </p>
                  <p className="mt-2 text-[11px] leading-5 text-[#697386]">
                    You are viewing the demonstration workspace. Live
                    notifications will appear when connected to the backend.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-l border-[#E5DED2] pl-4">
              <div className="grid h-8 w-8 place-items-center bg-[#0B162C] text-[10px] font-semibold text-[#E8D5A7]">
                SK
              </div>
              <div className="hidden sm:block">
                <p className="text-[11px] font-semibold text-[#0B162C]">
                  My account
                </p>
                <p className="text-[9px] text-[#697386]">Borrower</p>
              </div>
              <ChevronDown size={14} className="text-[#697386]" />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] space-y-8 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          {/* Welcome */}
          <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[690px]">
              <SectionLabel>Your financial journey</SectionLabel>
              <h1
                className="mt-4 text-[36px] font-semibold leading-[1.16] tracking-[-1.8px] text-[#0B162C] sm:text-[48px]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Your progress,
                <br />
                <span className="text-[#C59B43]">clearly seen.</span>
              </h1>
              <p className="mt-4 max-w-[570px] text-[13px] leading-7 text-[#697386]">
                Welcome back. Follow your loan application, keep track of
                repayments and understand every step of your financial trust
                journey.
              </p>
            </div>

            <Link
              href="/borrower/applications/new"
              className="inline-flex items-center justify-center gap-3 self-start bg-[#0B162C] px-6 py-4 text-[11px] font-semibold text-white transition hover:bg-[#132240] md:self-auto"
            >
              Start a new application
              <ArrowUpRight size={15} />
            </Link>
          </section>

          {/* Demo notice */}
          <div className="flex flex-wrap items-center gap-3 border border-[#E8D5A7] bg-[#F8F1E2] px-4 py-3 text-[10px] text-[#80652F]">
            <CircleAlert size={15} />
            <span className="font-semibold uppercase tracking-wider">
              Demonstration workspace
            </span>
            <span>
              All figures and application details are synthetic demo data,
              not live financial records.
            </span>
          </div>

          {/* Hero and identity */}
          <section className="grid gap-5 xl:grid-cols-[1.55fr_0.85fr]">
            <div className="relative min-h-[330px] overflow-hidden bg-[#132240]">
              <img
                src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1500&q=85"
                alt="Small business team working together"
                className="absolute inset-0 h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B162C]/95 via-[#0B162C]/65 to-transparent" />

              <div className="relative flex min-h-[330px] max-w-[550px] flex-col justify-center p-7 sm:p-10">
                <SectionLabel>Built around your ambitions</SectionLabel>
                <h2
                  className="mt-4 text-[27px] font-semibold leading-tight text-white sm:text-[35px]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  A clearer path
                  <br />
                  to your next milestone.
                </h2>
                <p className="mt-4 max-w-[380px] text-[12px] leading-6 text-white/80">
                  Your application, repayment progress and verifiable
                  financial records come together in one place.
                </p>
                <Link
                  href="/borrower/applications"
                  className="mt-6 inline-flex w-fit items-center gap-3 border border-white/60 px-5 py-3 text-[10px] font-semibold text-white transition hover:bg-white hover:text-[#0B162C]"
                >
                  Explore your applications <ArrowRight size={14} />
                </Link>
              </div>

              <div className="absolute bottom-5 right-5 hidden border border-[#E5DED2] bg-[#FCF9F4] p-4 sm:block">
                <p className="text-[9px] font-semibold uppercase tracking-widest text-[#94702B]">
                  Your next step
                </p>
                <p className="mt-2 text-[13px] font-semibold text-[#0B162C]">
                  Lender review
                </p>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-[#697386]">
                  <Clock3 size={12} className="text-[#C59B43]" />
                  In progress
                </div>
              </div>
            </div>

            {/* Identity */}
            <Panel className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <SectionLabel>Trust profile / 01</SectionLabel>
                <div className="mt-4 flex items-center justify-between">
                  <h2
                    className="text-[23px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    Your identity
                  </h2>
                  <ShieldCheck
                    size={27}
                    strokeWidth={1.5}
                    className="text-[#1B6B4A]"
                  />
                </div>

                <div className="mt-8 border border-[#D9E7DD] bg-[#F4F8F4] p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      size={22}
                      className="shrink-0 text-[#1B6B4A]"
                    />
                    <div>
                      <p className="text-[12px] font-semibold text-[#1B6B4A]">
                        Demo identity verified
                      </p>
                      <p className="mt-1 text-[10px] text-[#697386]">
                        Sample credential status
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between text-[10px]">
                  <span className="text-[#697386]">Credential status</span>
                  <span className="font-semibold text-[#1B6B4A]">
                    Verified
                  </span>
                </div>
                <div className="mt-3 h-1 bg-[#E5DED2]">
                  <div className="h-full w-full bg-[#1B6B4A]" />
                </div>
                <p className="mt-4 text-[10px] leading-5 text-[#697386]">
                  Demonstration status only. Actual identity verification
                  will be retrieved from the identity API.
                </p>
              </div>

              <Link
                href="/borrower/identity"
                className="mt-6 inline-flex items-center gap-2 border-b border-[#C59B43] pb-1 text-[10px] font-semibold text-[#94702B]"
              >
                View identity details <ArrowUpRight size={13} />
              </Link>
            </Panel>
          </section>

          {/* Financial snapshot */}
          <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <SectionLabel>At a glance</SectionLabel>
                <h2
                  className="mt-2 text-[23px] font-semibold text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Your financial snapshot
                </h2>
              </div>
              <p className="text-[10px] text-[#697386]">
                Sample figures · Demo only
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                label="Requested loan"
                value={formatINR(demo.requested)}
                note="Sample application amount"
                icon={Landmark}
              />
              <Metric
                label="Amount disbursed"
                value={formatINR(demo.disbursed)}
                note="Illustrative initial tranche"
                icon={Wallet}
              />
              <Metric
                label="Conditional amount"
                value={formatINR(demo.conditional)}
                note="Subject to eligibility and lender authorisation"
                icon={TrendingUp}
              />
              <Metric
                label="Loan tenure"
                value={`${demo.tenure} months`}
                note="Illustrative application tenure"
                icon={CalendarDays}
              />
            </div>
          </section>

          {/* Loan journey */}
          <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
            <Panel className="p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <SectionLabel>
                    Application / {demo.applicationId}
                  </SectionLabel>
                  <h2
                    className="mt-3 text-[23px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    Your loan journey
                  </h2>
                  <p className="mt-2 text-[10px] text-[#697386]">
                    Business growth facility · Synthetic demo
                  </p>
                </div>

                <span className="inline-flex items-center gap-2 border border-[#E8D5A7] bg-[#F8F1E2] px-3 py-2 text-[9px] font-semibold text-[#80652F]">
                  <Clock3 size={12} />
                  {demo.status}
                </span>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ["Requested", formatINR(demo.requested)],
                  ["Initial tranche", formatINR(demo.disbursed)],
                  ["Conditional tranche", formatINR(demo.conditional)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="border border-[#E5DED2] bg-[#FCF9F4] p-4"
                  >
                    <p className="text-[9px] text-[#697386]">{label}</p>
                    <p
                      className="mt-2 text-[18px] font-semibold text-[#0B162C]"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-8">
                <div className="mb-3 flex justify-between">
                  <p className="text-[11px] font-semibold text-[#0B162C]">
                    Disbursement progress
                  </p>
                  <p className="text-[10px] font-semibold text-[#94702B]">
                    {progress}% illustrative
                  </p>
                </div>
                <div className="h-2 bg-[#E5DED2]">
                  <div
                    className="h-full bg-[#C59B43] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[9px] text-[#697386]">
                  <span>₹0</span>
                  <span>{formatINR(demo.requested)}</span>
                </div>
              </div>

              <div className="mt-9">
                <p className="mb-6 text-[11px] font-semibold text-[#0B162C]">
                  Application milestones
                </p>

                <div className="grid grid-cols-2 gap-y-7 sm:grid-cols-4">
                  {[
                    {
                      title: "Submitted",
                      desc: "Application received",
                      state: "done",
                    },
                    {
                      title: "Assessment",
                      desc: "Risk review",
                      state: "done",
                    },
                    {
                      title: "Lender review",
                      desc: "Decision pending",
                      state: "current",
                    },
                    {
                      title: "Repayment",
                      desc: "Upcoming stage",
                      state: "waiting",
                    },
                  ].map((step, index) => (
                    <div key={step.title} className="relative">
                      {index !== 3 && (
                        <div className="absolute left-7 right-[-8px] top-3 hidden h-px bg-[#E5DED2] sm:block" />
                      )}
                      <div className="relative flex items-center gap-2">
                        <div
                          className={`grid h-6 w-6 shrink-0 place-items-center ${
                            step.state === "done"
                              ? "bg-[#E8F1E9] text-[#1B6B4A]"
                              : step.state === "current"
                                ? "bg-[#F4EFE6] text-[#94702B]"
                                : "border border-[#E5DED2] bg-white text-[#697386]"
                          }`}
                        >
                          {step.state === "done" ? (
                            <CheckCircle2 size={14} />
                          ) : step.state === "current" ? (
                            <Clock3 size={13} />
                          ) : (
                            <span className="text-[9px]">{index + 1}</span>
                          )}
                        </div>
                        <span className="text-[10px] font-semibold text-[#0B162C]">
                          {step.title}
                        </span>
                      </div>
                      <p className="ml-8 mt-2 text-[9px] text-[#697386]">
                        {step.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 border-t border-[#E5DED2] pt-5">
                <Link
                  href="/borrower/loans"
                  className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B] hover:text-[#0B162C]"
                >
                  View full loan details <ArrowRight size={14} />
                </Link>
              </div>
            </Panel>

            {/* Next action */}
            <div className="flex flex-col border border-[#D9D0BE] bg-[#F4EFE6] p-6 sm:p-7">
              <SectionLabel>Recommended next step</SectionLabel>

              <h2
                className="mt-6 text-[27px] font-semibold leading-tight text-[#0B162C]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Keep your
                <br />
                documents ready.
              </h2>
              <p className="mt-4 text-[11px] leading-6 text-[#697386]">
                Your application journey may require supporting documents.
                Review your document section to see what has been uploaded.
              </p>

              <div className="mt-7 border border-[#E5DED2] bg-white p-5">
                <div className="flex items-center gap-3">
                  <Files size={21} className="text-[#94702B]" />
                  <div>
                    <p className="text-[11px] font-semibold text-[#0B162C]">
                      Document centre
                    </p>
                    <p className="mt-1 text-[9px] text-[#697386]">
                      View and manage loan files
                    </p>
                  </div>
                </div>

                <Link
                  href="/borrower/documents"
                  className="mt-5 flex w-full items-center justify-center gap-2 bg-[#0B162C] py-3 text-[10px] font-semibold text-white transition hover:bg-[#132240]"
                >
                  Open documents <ArrowUpRight size={14} />
                </Link>
              </div>

              <div className="mt-auto flex items-start gap-2 pt-7 text-[9px] leading-5 text-[#697386]">
                <LockKeyhole size={13} className="mt-0.5 shrink-0" />
                Documents should be retrieved through the secure backend
                API. Never expose private IPFS credentials in the browser.
              </div>
            </div>
          </section>

          {/* Repayment and financial profile */}
          <section className="grid gap-5 xl:grid-cols-2">
            <Panel className="p-5 sm:p-7">
              <SectionLabel>Repayment overview</SectionLabel>
              <div className="mt-3 flex items-center justify-between">
                <h2
                  className="text-[23px] font-semibold text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Stay on track
                </h2>
                <CircleDollarSign
                  size={23}
                  strokeWidth={1.5}
                  className="text-[#94702B]"
                />
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3">
                <div className="border border-[#E5DED2] bg-[#FCF9F4] p-4">
                  <p className="text-[9px] text-[#697386]">
                    Next scheduled due date
                  </p>
                  <p className="mt-3 text-[13px] font-semibold text-[#0B162C]">
                    {demo.nextDue}
                  </p>
                </div>
                <div className="border border-[#E5DED2] bg-[#FCF9F4] p-4">
                  <p className="text-[9px] text-[#697386]">
                    Repayment progress
                  </p>
                  <p className="mt-3 text-[13px] font-semibold text-[#0B162C]">
                    Not started
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3 border border-[#E8D5A7] bg-[#F8F1E2] p-4">
                <Clock3 size={17} className="mt-0.5 shrink-0 text-[#94702B]" />
                <div>
                  <p className="text-[11px] font-semibold text-[#80652F]">
                    Illustrative repayment schedule
                  </p>
                  <p className="mt-1 text-[9px] leading-5 text-[#80652F]">
                    Actual due dates, amounts and repayment milestones will
                    be supplied by the backend after loan approval.
                  </p>
                </div>
              </div>

              <Link
                href="/borrower/repayments"
                className="mt-6 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
              >
                View repayment history <ArrowRight size={14} />
              </Link>
            </Panel>

            <Panel className="p-5 sm:p-7">
              <SectionLabel>Financial profile</SectionLabel>
              <div className="mt-3 flex items-center justify-between">
                <h2
                  className="text-[23px] font-semibold text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Your monthly picture
                </h2>
                <Activity
                  size={22}
                  strokeWidth={1.5}
                  className="text-[#94702B]"
                />
              </div>

              <div className="mt-8 space-y-6">
                <div>
                  <div className="mb-3 flex justify-between text-[10px]">
                    <span className="text-[#697386]">Monthly income</span>
                    <span className="font-semibold text-[#0B162C]">
                      {formatINR(demo.monthlyIncome)}
                    </span>
                  </div>
                  <div className="h-2 bg-[#E5DED2]">
                    <div className="h-full w-full bg-[#0B162C]" />
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex justify-between text-[10px]">
                    <span className="text-[#697386]">
                      Existing obligations
                    </span>
                    <span className="font-semibold text-[#0B162C]">
                      {formatINR(demo.monthlyObligations)}
                    </span>
                  </div>
                  <div className="h-2 bg-[#E5DED2]">
                    <div className="h-full w-1/2 bg-[#C59B43]" />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E5DED2] pt-5">
                  <span className="text-[10px] text-[#697386]">
                    Remaining before other expenses
                  </span>
                  <span
                    className="text-[20px] font-semibold text-[#1B6B4A]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {formatINR(
                      demo.monthlyIncome - demo.monthlyObligations
                    )}
                  </span>
                </div>
              </div>

              <p className="mt-5 text-[9px] leading-5 text-[#697386]">
                Sample financial information only. This is not an
                affordability calculation or an AI credit decision.
              </p>
            </Panel>
          </section>

          {/* Recent activity and trust */}
          <section className="grid gap-5 lg:grid-cols-2">
            <Panel className="p-5 sm:p-6">
              <SectionLabel>Recent activity</SectionLabel>
              <h2
                className="mt-3 text-[21px] font-semibold text-[#0B162C]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Your latest updates
              </h2>

              <div className="mt-6 space-y-5">
                {[
                  {
                    icon: CheckCircle2,
                    title: "Application submitted",
                    description: "Demo application created",
                    status: "DEMO",
                  },
                  {
                    icon: Activity,
                    title: "Assessment stage",
                    description: "Sample workflow status",
                    status: "DEMO",
                  },
                  {
                    icon: Clock3,
                    title: "Lender review",
                    description: "Awaiting decision in demo",
                    status: "DEMO",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-3"
                    >
                      <div className="grid h-9 w-9 place-items-center bg-[#F4EFE6] text-[#94702B]">
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-[#0B162C]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-[9px] text-[#697386]">
                          {item.description}
                        </p>
                      </div>
                      <span className="text-[8px] font-semibold tracking-wider text-[#94702B]">
                        {item.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel className="p-5 sm:p-6">
              <SectionLabel>Financial trust</SectionLabel>
              <h2
                className="mt-3 text-[21px] font-semibold text-[#0B162C]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                More than a loan application.
              </h2>
              <p className="mt-3 max-w-[440px] text-[11px] leading-6 text-[#697386]">
                UdyamFlow brings identity, lending activity and verifiable
                financial records together in one connected journey.
              </p>

              <div className="mt-6 grid grid-cols-3 border border-[#E5DED2]">
                {[
                  { icon: Fingerprint, label: "Identity" },
                  { icon: Landmark, label: "Lending" },
                  { icon: ShieldCheck, label: "Trust records" },
                ].map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className={`px-2 py-5 text-center ${
                        index !== 2 ? "border-r border-[#E5DED2]" : ""
                      }`}
                    >
                      <Icon
                        size={21}
                        strokeWidth={1.5}
                        className="mx-auto text-[#94702B]"
                      />
                      <p className="mt-3 text-[9px] font-medium text-[#0B162C]">
                        {item.label}
                      </p>
                    </div>
                  );
                })}
              </div>

              <Link
                href="/borrower/passport"
                className="mt-6 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
              >
                Explore Financial Trust Passport <ArrowUpRight size={14} />
              </Link>
            </Panel>
          </section>

          {/* Footer */}
          <footer className="flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[9px] text-[#697386] sm:flex-row sm:items-center">
            <p className="font-semibold tracking-[1.5px] text-[#0B162C]">
              UDYAMFLOW · FINANCIAL TRUST NETWORK
            </p>
            <p>DEMONSTRATION DATA ONLY · NO REAL MONEY MOVEMENT</p>
          </footer>
        </div>
      </main>
    </div>
  );
}

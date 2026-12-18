
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Fingerprint,
  Landmark,
  LockKeyhole,
  Menu,
  ShieldCheck,
  Wallet,
  CircleAlert,
  TrendingUp,
  CreditCard,
  Download,
  Activity,
  X,
  BriefcaseBusiness,
  ClipboardList,
  Search,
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
};

const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const loan = {
  id: "UF-DEMO-3148",
  name: "Business Growth Facility",
  purpose: "Inventory and working capital",
  requested: 100000,
  approved: 100000,
  disbursed: 50000,
  conditional: 50000,
  tenure: 6,
  status: "Repayment in progress",
  applicationDate: "08 December 2026",
  nextDue: "12 January 2027",
  paid: 0,
  demo: true,
};

const milestones = [
  {
    title: "Application submitted",
    description: "Your loan application was received.",
    date: "08 Dec 2026",
    state: "done",
  },
  {
    title: "Risk assessment",
    description: "The application assessment was completed.",
    date: "09 Dec 2026",
    state: "done",
  },
  {
    title: "Lender decision",
    description: "The illustrative loan decision was recorded.",
    date: "10 Dec 2026",
    state: "done",
  },
  {
    title: "Initial disbursement",
    description: "Illustrative initial tranche of ₹50,000.",
    date: "11 Dec 2026",
    state: "done",
  },
  {
    title: "Repayment milestone",
    description: "Repayment progress is awaiting confirmation.",
    date: "Upcoming",
    state: "current",
  },
  {
    title: "Conditional tranche",
    description: "Requires eligibility confirmation and lender authorisation.",
    date: "Not yet authorised",
    state: "waiting",
  },
];

const navigation = [
  { label: "Overview", href: "/borrower" },
  { label: "New application", href: "/borrower/applications/new" },
  { label: "My applications", href: "/borrower/applications" },
  { label: "Loan details", href: "/borrower/loans" },
  { label: "Repayments", href: "/borrower/repayments" },
  { label: "Documents", href: "/borrower/documents" },
  { label: "Trust passport", href: "/borrower/passport" },
  { label: "Identity verification", href: "/borrower/identity" },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
      {children}
    </p>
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
    <section className={`border border-[#E5DED2] bg-white ${className}`}>
      {children}
    </section>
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
  icon: React.ElementType;
}) {
  return (
    <div className="border border-[#E5DED2] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-medium text-[#697386]">{label}</p>
        <Icon size={18} strokeWidth={1.6} className="text-[#94702B]" />
      </div>
      <p
        className="mt-5 text-[24px] font-semibold tracking-tight text-[#0B162C]"
        style={{ fontFamily: "Sora, sans-serif" }}
      >
        {value}
      </p>
      <p className="mt-2 text-[9px] leading-5 text-[#697386]">{note}</p>
    </div>
  );
}

function Sidebar({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  return (
    <>
      {open && (
        <button
          aria-label="Close navigation overlay"
          onClick={close}
          className="fixed inset-0 z-40 bg-[#0B162C]/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-[#E5DED2] bg-[#FCF9F4] px-6 py-6 transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/borrower" className="mb-12 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center bg-[#0B162C] text-[#E8D5A7]">
            <Landmark size={20} />
          </div>
          <div>
            <p
              className="text-[20px] font-bold text-[#0B162C]"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Udyam<span className="text-[#C59B43]">Flow</span>
            </p>
            <p className="text-[9px] tracking-[1.4px] text-[#697386]">
              FINANCIAL TRUST NETWORK
            </p>
          </div>
        </Link>

        <p className="mb-4 text-[10px] font-semibold uppercase tracking-[1.7px] text-[#697386]">
          Borrower workspace
        </p>

        <nav className="flex-1 space-y-1">
          {navigation.map((item) => {
            const active = item.label === "Loan details";
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className={`block border-l-2 px-3 py-3 text-[12px] transition ${
                  active
                    ? "border-[#C59B43] bg-[#F4EFE6] font-semibold text-[#0B162C]"
                    : "border-transparent text-[#697386] hover:bg-[#F4EFE6] hover:text-[#0B162C]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border border-[#E5DED2] bg-white p-4">
          <LockKeyhole size={18} className="text-[#94702B]" />
          <p className="mt-3 text-[11px] font-semibold text-[#0B162C]">
            Trust by design.
          </p>
          <p className="mt-1 text-[9px] leading-5 text-[#697386]">
            Transparent lending and verifiable financial records.
          </p>
          <Link
            href="/borrower/passport"
            className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
          >
            Explore passport <ArrowUpRight size={13} />
          </Link>
        </div>

        <div className="mt-5 flex items-center gap-3 border-t border-[#E5DED2] pt-5">
          <div className="grid h-9 w-9 place-items-center bg-[#0B162C] text-[10px] font-semibold text-[#E8D5A7]">
            SK
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#0B162C]">
              Borrower account
            </p>
            <p className="text-[9px] text-[#697386]">Personal workspace</p>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function LoansPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [activeTab, setActiveTab] = useState("Journey");
  const [search, setSearch] = useState("");

  const disbursementProgress =
    (loan.disbursed / loan.approved) * 100;

  const tabs = ["Journey", "Tranches", "Repayments"];

  const filteredMilestones = milestones.filter((item) =>
    `${item.title} ${item.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main
      className="min-h-screen bg-[#FCF9F4] text-[#0B162C]"
      style={{ fontFamily: "DM Sans, sans-serif" }}
    >
      <Sidebar
        open={mobileOpen}
        close={() => setMobileOpen(false)}
      />

      <div className="min-h-screen lg:pl-[258px]">
        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-sm sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden"
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-[9px] uppercase tracking-[1.7px] text-[#94702B]">
                Borrower workspace
              </p>
              <p className="mt-1 text-[12px] font-semibold text-[#0B162C]">
                My loans / Loan details
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <button
              onClick={() => setNotifications((value) => !value)}
              aria-label="Notifications"
              className="relative text-[#0B162C]"
            >
              <Bell size={18} />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#C59B43]" />
            </button>

            {notifications && (
              <div className="absolute right-5 top-16 z-50 w-[260px] border border-[#E5DED2] bg-white p-4 shadow-lg sm:right-10">
                <p className="text-[12px] font-semibold">Notifications</p>
                <p className="mt-2 text-[10px] leading-5 text-[#697386]">
                  This is a demonstration workspace. Live notifications
                  will appear after backend integration.
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 border-l border-[#E5DED2] pl-4">
              <div className="grid h-8 w-8 place-items-center bg-[#0B162C] text-[10px] font-semibold text-[#E8D5A7]">
                SK
              </div>
              <div className="hidden sm:block">
                <p className="text-[11px] font-semibold">My account</p>
                <p className="text-[9px] text-[#697386]">Borrower</p>
              </div>
              <ChevronDown size={14} className="text-[#697386]" />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] space-y-8 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          {/* Page intro */}
          <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <Link
                href="/borrower"
                className="mb-5 inline-flex items-center gap-2 text-[10px] font-medium text-[#697386] hover:text-[#94702B]"
              >
                <ArrowLeft size={13} />
                Back to overview
              </Link>

              <SectionLabel>Your lending journey</SectionLabel>
              <h1
                className="mt-3 text-[34px] font-semibold leading-tight tracking-[-1.5px] text-[#0B162C] sm:text-[45px]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Your loan,
                <br />
                <span className="text-[#C59B43]">every step visible.</span>
              </h1>
              <p className="mt-4 max-w-[590px] text-[12px] leading-7 text-[#697386]">
                Understand your loan status, track disbursements and
                follow repayment milestones from one transparent
                workspace.
              </p>
            </div>

            <Link
              href="/borrower/applications/new"
              className="inline-flex items-center justify-center gap-3 self-start bg-[#0B162C] px-5 py-4 text-[10px] font-semibold text-white transition hover:bg-[#132240] md:self-auto"
            >
              Apply for another loan <ArrowUpRight size={15} />
            </Link>
          </section>

          {/* Demo notice */}
          <div className="flex flex-wrap items-center gap-2 border border-[#E8D5A7] bg-[#F8F1E2] px-4 py-3 text-[10px] text-[#80652F]">
            <CircleAlert size={14} />
            <span className="font-semibold uppercase tracking-wider">
              Demo loan record
            </span>
            <span>
              All financial figures and status information on this page
              are synthetic demonstration data.
            </span>
          </div>

          {/* Loan hero */}
          <section className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
            <div className="relative min-h-[290px] overflow-hidden bg-[#132240]">
              <img
                src="https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1500&q=85"
                alt="Small business owners discussing their business growth"
                className="absolute inset-0 h-full w-full object-cover opacity-45"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B162C]/95 via-[#0B162C]/75 to-[#0B162C]/15" />

              <div className="relative flex min-h-[290px] flex-col justify-center p-7 sm:p-9">
                <SectionLabel>Active loan / {loan.id}</SectionLabel>
                <h2
                  className="mt-4 max-w-[470px] text-[26px] font-semibold leading-tight text-white sm:text-[33px]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  {loan.name}
                </h2>
                <p className="mt-3 text-[11px] text-white/75">
                  Funding purpose · {loan.purpose}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 border border-[#E8D5A7]/50 bg-[#C59B43]/15 px-3 py-2 text-[10px] font-semibold text-[#F4DEAE]">
                    <Clock3 size={13} />
                    {loan.status}
                  </span>
                  <span className="border border-white/30 px-3 py-2 text-[9px] text-white/75">
                    {loan.demo ? "DEMONSTRATION RECORD" : "LIVE RECORD"}
                  </span>
                </div>
              </div>
            </div>

            <Panel className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <SectionLabel>Total approved amount</SectionLabel>
                <p
                  className="mt-4 text-[32px] font-semibold tracking-tight text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  {formatINR(loan.approved)}
                </p>
                <p className="mt-2 text-[10px] text-[#697386]">
                  Illustrative approved facility
                </p>
              </div>

              <div className="mt-7 border-t border-[#E5DED2] pt-5">
                <div className="mb-3 flex justify-between text-[10px]">
                  <span className="text-[#697386]">Disbursement progress</span>
                  <span className="font-semibold text-[#94702B]">
                    {disbursementProgress}%
                  </span>
                </div>
                <div className="flex h-2 overflow-hidden bg-[#E5DED2]">
                  <div
                    className="bg-[#0B162C]"
                    style={{ width: `${disbursementProgress}%` }}
                  />
                  <div className="flex-1 bg-[#C59B43]/30" />
                </div>
                <div className="mt-3 flex justify-between text-[9px]">
                  <span className="text-[#697386]">Disbursed</span>
                  <span className="font-semibold text-[#0B162C]">
                    {formatINR(loan.disbursed)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-[9px]">
                  <span className="text-[#697386]">Conditional amount</span>
                  <span className="font-semibold text-[#94702B]">
                    {formatINR(loan.conditional)}
                  </span>
                </div>
              </div>
            </Panel>
          </section>

          {/* Loan metrics */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Approved amount"
              value={formatINR(loan.approved)}
              note="Illustrative lender decision"
              icon={Landmark}
            />
            <Metric
              label="Amount disbursed"
              value={formatINR(loan.disbursed)}
              note="Illustrative initial tranche"
              icon={Wallet}
            />
            <Metric
              label="Remaining conditional"
              value={formatINR(loan.conditional)}
              note="Not yet authorised for disbursement"
              icon={TrendingUp}
            />
            <Metric
              label="Loan tenure"
              value={`${loan.tenure} months`}
              note="Illustrative loan term"
              icon={CalendarDays}
            />
          </section>

          {/* Tabs */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DED2]">
              <div className="flex gap-7">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`border-b-2 px-1 pb-4 text-[11px] font-semibold transition ${
                      activeTab === tab
                        ? "border-[#C59B43] text-[#0B162C]"
                        : "border-transparent text-[#697386] hover:text-[#0B162C]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <span className="mb-3 text-[9px] text-[#697386]">
                Application {loan.id}
              </span>
            </div>

            {activeTab === "Journey" && (
              <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
                <Panel className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <SectionLabel>Application timeline</SectionLabel>
                      <h2
                        className="mt-3 text-[21px] font-semibold text-[#0B162C]"
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        Your loan journey
                      </h2>
                      <p className="mt-2 text-[10px] text-[#697386]">
                        Follow the key stages of your loan lifecycle.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 border border-[#E5DED2] px-3 py-2">
                      <Search size={13} className="text-[#697386]" />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Find a milestone"
                        className="w-[115px] bg-transparent text-[10px] outline-none placeholder:text-[#9A9FA8]"
                      />
                    </div>
                  </div>

                  <div className="mt-8">
                    {filteredMilestones.length === 0 ? (
                      <div className="border border-dashed border-[#DCD4C7] p-8 text-center">
                        <Search
                          size={22}
                          className="mx-auto text-[#94702B]"
                        />
                        <p className="mt-3 text-[11px] font-semibold">
                          No matching milestones
                        </p>
                        <p className="mt-1 text-[10px] text-[#697386]">
                          Try a different search term.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-0">
                        {filteredMilestones.map((item, index) => (
                          <div
                            key={item.title}
                            className="relative flex gap-4 pb-7 last:pb-0"
                          >
                            {index !== filteredMilestones.length - 1 && (
                              <div className="absolute bottom-0 left-[13px] top-7 w-px bg-[#E5DED2]" />
                            )}

                            <div
                              className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center ${
                                item.state === "done"
                                  ? "bg-[#E8F1E9] text-[#1B6B4A]"
                                  : item.state === "current"
                                    ? "bg-[#F4EFE6] text-[#94702B]"
                                    : "border border-[#E5DED2] bg-white text-[#9A9FA8]"
                              }`}
                            >
                              {item.state === "done" ? (
                                <CheckCircle2 size={15} />
                              ) : item.state === "current" ? (
                                <Clock3 size={15} />
                              ) : (
                                <span className="text-[10px]">
                                  {index + 1}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap justify-between gap-2">
                                <p className="text-[12px] font-semibold text-[#0B162C]">
                                  {item.title}
                                </p>
                                <span className="text-[9px] text-[#94702B]">
                                  {item.date}
                                </span>
                              </div>
                              <p className="mt-2 text-[10px] leading-5 text-[#697386]">
                                {item.description}
                              </p>
                              <span
                                className={`mt-2 inline-flex px-2 py-1 text-[8px] font-semibold uppercase tracking-wider ${
                                  item.state === "done"
                                    ? "bg-[#E8F1E9] text-[#1B6B4A]"
                                    : item.state === "current"
                                      ? "bg-[#F8F1E2] text-[#94702B]"
                                      : "bg-[#F4EFE6] text-[#697386]"
                                }`}
                              >
                                {item.state === "done"
                                  ? "Completed · Demo"
                                  : item.state === "current"
                                    ? "In progress · Demo"
                                    : "Upcoming · Demo"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Panel>

                <div className="space-y-5">
                  <Panel className="p-5">
                    <SectionLabel>Upcoming milestone</SectionLabel>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center bg-[#F4EFE6] text-[#94702B]">
                        <CalendarDays size={19} />
                      </div>
                      <div>
                        <p className="text-[12px] font-semibold text-[#0B162C]">
                          Repayment milestone
                        </p>
                        <p className="mt-1 text-[9px] text-[#697386]">
                          Illustrative schedule
                        </p>
                      </div>
                    </div>
                    <p
                      className="mt-6 text-[22px] font-semibold text-[#0B162C]"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      {loan.nextDue}
                    </p>
                    <p className="mt-2 text-[9px] leading-5 text-[#697386]">
                      Actual repayment dates and amounts must be retrieved
                      from the backend.
                    </p>
                    <Link
                      href="/borrower/repayments"
                      className="mt-5 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
                    >
                      View repayments <ArrowRight size={13} />
                    </Link>
                  </Panel>

                  <div className="border border-[#D9D0BE] bg-[#F4EFE6] p-5">
                    <ShieldCheck size={21} className="text-[#94702B]" />
                    <h3
                      className="mt-4 text-[17px] font-semibold text-[#0B162C]"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      Your trust, made visible.
                    </h3>
                    <p className="mt-2 text-[10px] leading-5 text-[#697386]">
                      Your loan journey can be supported by verifiable
                      identity, financial and audit records.
                    </p>
                    <Link
                      href="/borrower/passport"
                      className="mt-4 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
                    >
                      Open trust passport <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "Tranches" && (
              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <Panel className="p-6 sm:p-7">
                  <SectionLabel>Tranche 01</SectionLabel>
                  <div className="mt-4 flex items-start justify-between">
                    <div>
                      <h2
                        className="text-[21px] font-semibold text-[#0B162C]"
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        Initial disbursement
                      </h2>
                      <p className="mt-2 text-[10px] text-[#697386]">
                        Illustrative first tranche
                      </p>
                    </div>
                    <CheckCircle2
                      size={23}
                      className="text-[#1B6B4A]"
                    />
                  </div>
                  <p
                    className="mt-7 text-[30px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {formatINR(loan.disbursed)}
                  </p>
                  <div className="mt-5 border-t border-[#E5DED2] pt-4">
                    <span className="bg-[#E8F1E9] px-3 py-2 text-[9px] font-semibold text-[#1B6B4A]">
                      DISBURSED · DEMO
                    </span>
                  </div>
                </Panel>

                <Panel className="p-6 sm:p-7">
                  <SectionLabel>Tranche 02</SectionLabel>
                  <div className="mt-4 flex items-start justify-between">
                    <div>
                      <h2
                        className="text-[21px] font-semibold text-[#0B162C]"
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        Conditional disbursement
                      </h2>
                      <p className="mt-2 text-[10px] text-[#697386]">
                        Subject to further conditions
                      </p>
                    </div>
                    <Clock3 size={23} className="text-[#94702B]" />
                  </div>
                  <p
                    className="mt-7 text-[30px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {formatINR(loan.conditional)}
                  </p>
                  <div className="mt-5 border-t border-[#E5DED2] pt-4">
                    <span className="bg-[#F8F1E2] px-3 py-2 text-[9px] font-semibold text-[#94702B]">
                      AWAITING AUTHORISATION
                    </span>
                  </div>
                </Panel>

                <div className="border border-[#E8D5A7] bg-[#F8F1E2] p-5 lg:col-span-2">
                  <div className="flex items-start gap-3">
                    <CircleAlert
                      size={18}
                      className="mt-0.5 shrink-0 text-[#94702B]"
                    />
                    <div>
                      <p className="text-[11px] font-semibold text-[#80652F]">
                        Important: milestone completion does not release
                        funds automatically.
                      </p>
                      <p className="mt-2 text-[10px] leading-5 text-[#80652F]">
                        The backend must confirm tranche eligibility, and
                        the lender must authorise subsequent disbursement.
                        This page does not initiate any financial
                        transaction.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "Repayments" && (
              <Panel className="mt-6 p-6 sm:p-8">
                <SectionLabel>Repayment overview</SectionLabel>
                <h2
                  className="mt-3 text-[22px] font-semibold text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Repayment history
                </h2>
                <p className="mt-2 max-w-[500px] text-[11px] leading-6 text-[#697386]">
                  Your repayment events and remaining balance will be
                  displayed here using the loan timeline returned by
                  the backend.
                </p>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="border border-[#E5DED2] bg-[#FCF9F4] p-5">
                    <p className="text-[10px] text-[#697386]">
                      Illustrative repayment progress
                    </p>
                    <p
                      className="mt-3 text-[22px] font-semibold text-[#0B162C]"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      Not started
                    </p>
                  </div>
                  <div className="border border-[#E5DED2] bg-[#FCF9F4] p-5">
                    <p className="text-[10px] text-[#697386]">
                      Next illustrative due date
                    </p>
                    <p
                      className="mt-3 text-[17px] font-semibold text-[#0B162C]"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      {loan.nextDue}
                    </p>
                  </div>
                </div>

                <Link
                  href="/borrower/repayments"
                  className="mt-7 inline-flex items-center gap-2 bg-[#0B162C] px-5 py-3 text-[10px] font-semibold text-white hover:bg-[#132240]"
                >
                  Open repayment page <ArrowRight size={14} />
                </Link>
              </Panel>
            )}
          </section>

          {/* Documents and assessment */}
          <section className="grid gap-5 lg:grid-cols-2">
            <Panel className="p-6">
              <div className="flex items-center gap-3">
                <FileText size={21} className="text-[#94702B]" />
                <div>
                  <SectionLabel>Loan documents</SectionLabel>
                  <h3 className="mt-2 text-[17px] font-semibold text-[#0B162C]">
                    Your loan records
                  </h3>
                </div>
              </div>
              <p className="mt-4 text-[10px] leading-5 text-[#697386]">
                Access loan agreements and supporting documents through
                the secure document service.
              </p>
              <Link
                href="/borrower/documents"
                className="mt-5 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
              >
                View documents <ArrowUpRight size={13} />
              </Link>
            </Panel>

            <Panel className="p-6">
              <div className="flex items-center gap-3">
                <Activity size={21} className="text-[#94702B]" />
                <div>
                  <SectionLabel>AI-assisted assessment</SectionLabel>
                  <h3 className="mt-2 text-[17px] font-semibold text-[#0B162C]">
                    Understand your assessment
                  </h3>
                </div>
              </div>
              <p className="mt-4 text-[10px] leading-5 text-[#697386]">
                Review explainable risk indicators and assessment
                information, when supplied by the backend.
              </p>
              <Link
                href="/borrower/loans"
                className="mt-5 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
              >
                Loan overview <ArrowUpRight size={13} />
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
      </div>
    </main>
  );
}

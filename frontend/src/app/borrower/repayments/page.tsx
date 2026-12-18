
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  Download,
  FileText,
  IndianRupee,
  Landmark,
  LockKeyhole,
  Menu,
  Receipt,
  Search,
  ShieldCheck,
  Wallet,
  X,
  CircleAlert,
  TrendingUp,
  Activity,
  RefreshCw,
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

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

type Repayment = {
  id: string;
  date: string;
  amount: number;
  description: string;
  status: "Completed" | "Upcoming" | "Pending";
  method: string;
};

const initialRepayments: Repayment[] = [
  {
    id: "DEMO-RP-001",
    date: "12 January 2027",
    amount: 10000,
    description: "First scheduled repayment",
    status: "Upcoming",
    method: "Not initiated",
  },
  {
    id: "DEMO-RP-002",
    date: "12 February 2027",
    amount: 10000,
    description: "Second scheduled repayment",
    status: "Upcoming",
    method: "Not initiated",
  },
  {
    id: "DEMO-RP-003",
    date: "12 March 2027",
    amount: 10000,
    description: "Third scheduled repayment",
    status: "Upcoming",
    method: "Not initiated",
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
            const active = item.label === "Repayments";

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
          <ShieldCheck size={19} className="text-[#94702B]" />
          <p className="mt-3 text-[11px] font-semibold text-[#0B162C]">
            Financial trust.
          </p>
          <p className="mt-1 text-[9px] leading-5 text-[#697386]">
            Transparent repayments and verifiable financial records.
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

function Status({ status }: { status: Repayment["status"] }) {
  const styles = {
    Completed: "bg-[#E8F1E9] text-[#1B6B4A]",
    Upcoming: "bg-[#F8F1E2] text-[#94702B]",
    Pending: "bg-[#F4EFE6] text-[#697386]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[9px] font-semibold ${styles[status]}`}
    >
      {status === "Completed" ? (
        <CheckCircle2 size={12} />
      ) : (
        <Clock3 size={12} />
      )}
      {status}
    </span>
  );
}

export default function RepaymentsPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [repayments, setRepayments] = useState(initialRepayments);
  const [selectedRepayment, setSelectedRepayment] =
    useState<Repayment | null>(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [demoMessage, setDemoMessage] = useState("");

  // Synthetic demonstration values only.
  const principal = 100000;
  const disbursed = 50000;
  const illustrativeOutstanding = 50000;

  const completedAmount = repayments
    .filter((item) => item.status === "Completed")
    .reduce((total, item) => total + item.amount, 0);

  const filteredRepayments = useMemo(() => {
    return repayments.filter((item) => {
      const matchesFilter =
        filter === "All" || item.status === filter;

      const matchesSearch =
        `${item.id} ${item.description} ${item.date}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [repayments, filter, search]);

  const handleDemoRepayment = () => {
    if (!selectedRepayment) return;

    setRepayments((current) =>
      current.map((item) =>
        item.id === selectedRepayment.id
          ? {
              ...item,
              status: "Completed",
              method: "Demo simulation",
            }
          : item
      )
    );

    setConfirmationOpen(false);
    setSelectedRepayment(null);
    setDemoMessage(
      "Demonstration repayment recorded locally. No real payment was processed."
    );
  };

  const openConfirmation = (repayment: Repayment) => {
    setSelectedRepayment(repayment);
    setConfirmationOpen(true);
  };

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
                Repayments / Overview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative">
              <button
                onClick={() => setNotifications((value) => !value)}
                aria-label="Notifications"
                className="relative text-[#0B162C]"
              >
                <Bell size={18} />
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#C59B43]" />
              </button>

              {notifications && (
                <div className="absolute right-0 top-9 z-50 w-[260px] border border-[#E5DED2] bg-white p-4 shadow-lg">
                  <p className="text-[12px] font-semibold">
                    Notifications
                  </p>
                  <p className="mt-2 text-[10px] leading-5 text-[#697386]">
                    Live repayment notifications will appear here after
                    backend integration.
                  </p>
                </div>
              )}
            </div>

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
          {/* Intro */}
          <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <Link
                href="/borrower"
                className="mb-5 inline-flex items-center gap-2 text-[10px] font-medium text-[#697386] hover:text-[#94702B]"
              >
                <ArrowLeft size={13} />
                Back to overview
              </Link>

              <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
                Your financial journey
              </p>

              <h1
                className="mt-3 text-[34px] font-semibold leading-tight tracking-[-1.5px] text-[#0B162C] sm:text-[45px]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Repay with clarity.
                <br />
                <span className="text-[#C59B43]">
                  Stay in control.
                </span>
              </h1>

              <p className="mt-4 max-w-[580px] text-[12px] leading-7 text-[#697386]">
                Track repayment milestones, understand your outstanding
                balance and keep your financial journey transparent.
              </p>
            </div>

            <Link
              href="/borrower/loans"
              className="inline-flex items-center justify-center gap-3 self-start border border-[#DCD4C7] px-5 py-4 text-[10px] font-semibold text-[#0B162C] transition hover:bg-[#F4EFE6] md:self-auto"
            >
              View loan details <ArrowUpRight size={15} />
            </Link>
          </section>

          {/* Demo notice */}
          <div className="flex flex-wrap items-center gap-2 border border-[#E8D5A7] bg-[#F8F1E2] px-4 py-3 text-[10px] text-[#80652F]">
            <CircleAlert size={14} />
            <span className="font-semibold uppercase tracking-wider">
              Demonstration workspace
            </span>
            <span>
              All repayment figures are synthetic. No real payment
              transactions are processed.
            </span>
          </div>

          {demoMessage && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 border border-[#B9D6C1] bg-[#E8F1E9] px-4 py-3 text-[10px] text-[#1B6B4A]"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} />
                {demoMessage}
              </div>
              <button
                onClick={() => setDemoMessage("")}
                aria-label="Dismiss message"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Hero */}
          <section className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
            <div className="relative min-h-[255px] overflow-hidden bg-[#132240]">
              <img
                src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1400&q=85"
                alt="Business financial planning and repayment documents"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />

              <div className="absolute inset-0 bg-gradient-to-r from-[#0B162C]/95 via-[#0B162C]/80 to-[#0B162C]/20" />

              <div className="relative flex min-h-[255px] flex-col justify-center p-7 sm:p-9">
                <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#E8D5A7]">
                  Loan account · UF-DEMO-3148
                </p>

                <h2
                  className="mt-4 text-[27px] font-semibold leading-tight text-white sm:text-[32px]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Every repayment
                  <br />
                  builds your trust.
                </h2>

                <p className="mt-3 max-w-[400px] text-[11px] leading-6 text-white/70">
                  A transparent repayment experience designed to
                  support your financial progress.
                </p>

                <div className="mt-6 flex items-center gap-2">
                  <span className="border border-[#E8D5A7]/50 bg-[#C59B43]/15 px-3 py-2 text-[9px] font-semibold text-[#F4DEAE]">
                    REPAYMENT TRACKING
                  </span>
                  <span className="border border-white/30 px-3 py-2 text-[9px] text-white/75">
                    DEMO RECORD
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-[#E5DED2] bg-white p-6 sm:p-7">
              <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
                Outstanding balance
              </p>

              <p
                className="mt-5 text-[34px] font-semibold tracking-tight text-[#0B162C]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {money(illustrativeOutstanding)}
              </p>

              <p className="mt-2 text-[10px] text-[#697386]">
                Illustrative balance, not a live payoff quote.
              </p>

              <div className="mt-7 border-t border-[#E5DED2] pt-5">
                <div className="mb-3 flex justify-between text-[10px]">
                  <span className="text-[#697386]">
                    Illustrative repayment progress
                  </span>
                  <span className="font-semibold text-[#94702B]">
                    {Math.round((completedAmount / principal) * 100)}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden bg-[#E5DED2]">
                  <div
                    className="h-full bg-[#1B6B4A] transition-all"
                    style={{
                      width: `${Math.min(
                        (completedAmount / principal) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-3 flex justify-between text-[9px]">
                  <span className="text-[#697386]">Recorded in demo</span>
                  <span className="font-semibold text-[#1B6B4A]">
                    {money(completedAmount)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Metrics */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Original loan amount"
              value={money(principal)}
              note="Synthetic demonstration facility"
              icon={Landmark}
            />
            <Metric
              label="Amount disbursed"
              value={money(disbursed)}
              note="Illustrative initial tranche"
              icon={Wallet}
            />
            <Metric
              label="Outstanding balance"
              value={money(illustrativeOutstanding)}
              note="Illustrative balance"
              icon={CreditCard}
            />
            <Metric
              label="Completed repayments"
              value={String(
                repayments.filter((r) => r.status === "Completed").length
              )}
              note="Local demo records"
              icon={CheckCircle2}
            />
          </section>

          {/* Upcoming repayment */}
          <section className="grid gap-5 xl:grid-cols-[1fr_0.75fr]">
            <div className="border border-[#E5DED2] bg-white p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
                    Next scheduled repayment
                  </p>
                  <h2
                    className="mt-3 text-[22px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    Your next milestone.
                  </h2>
                </div>
                <div className="grid h-11 w-11 place-items-center bg-[#F4EFE6] text-[#94702B]">
                  <CalendarDays size={21} />
                </div>
              </div>

              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[9px] text-[#697386]">
                    Illustrative due date
                  </p>
                  <p
                    className="mt-2 text-[22px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    12 Jan 2027
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-[#697386]">
                    Illustrative repayment amount
                  </p>
                  <p
                    className="mt-2 text-[22px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {money(10000)}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-start gap-3 border border-[#E8D5A7] bg-[#F8F1E2] p-4">
                <Clock3
                  size={16}
                  className="mt-0.5 shrink-0 text-[#94702B]"
                />
                <p className="text-[10px] leading-5 text-[#80652F]">
                  This is a sample repayment schedule for the UI
                  demonstration. The actual due date and amount must
                  come from the backend.
                </p>
              </div>
            </div>

            <div className="relative overflow-hidden bg-[#F4EFE6] p-6 sm:p-7">
              <img
                src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=85"
                alt="Business financial planning workspace"
                className="absolute inset-0 h-full w-full object-cover opacity-[0.13]"
              />

              <div className="relative">
                <ShieldCheck size={23} className="text-[#94702B]" />
                <h3
                  className="mt-5 max-w-[280px] text-[21px] font-semibold leading-tight text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Good financial habits create lasting trust.
                </h3>
                <p className="mt-3 max-w-[310px] text-[10px] leading-6 text-[#697386]">
                  Your verified repayment history can contribute to
                  your Financial Trust Passport when recorded by the
                  platform.
                </p>
                <Link
                  href="/borrower/passport"
                  className="mt-6 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B]"
                >
                  Explore your trust passport
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </section>

          {/* Repayment history */}
          <section className="border border-[#E5DED2] bg-white">
            <div className="flex flex-col justify-between gap-5 border-b border-[#E5DED2] p-5 sm:flex-row sm:items-center sm:p-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
                  Payment records
                </p>
                <h2
                  className="mt-3 text-[21px] font-semibold text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Repayment history
                </h2>
                <p className="mt-2 text-[10px] text-[#697386]">
                  Review your scheduled and completed repayment records.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 border border-[#DCD4C7] px-3 py-2">
                  <Search size={13} className="text-[#697386]" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search records"
                    className="w-[120px] bg-transparent text-[10px] outline-none placeholder:text-[#9A9FA8]"
                  />
                </div>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  className="border border-[#DCD4C7] bg-white px-3 py-2 text-[10px] text-[#0B162C] outline-none"
                >
                  <option value="All">All statuses</option>
                  <option value="Completed">Completed</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-[#FCF9F4]">
                  <tr className="text-[9px] font-semibold uppercase tracking-wider text-[#697386]">
                    <th className="px-6 py-4">Repayment</th>
                    <th className="px-6 py-4">Description</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Method</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRepayments.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-[#E5DED2] text-[10px]"
                    >
                      <td className="px-6 py-5 font-semibold text-[#0B162C]">
                        {item.id}
                      </td>
                      <td className="px-6 py-5 text-[#697386]">
                        {item.description}
                      </td>
                      <td className="px-6 py-5 text-[#697386]">
                        {item.date}
                      </td>
                      <td className="px-6 py-5 font-semibold text-[#0B162C]">
                        {money(item.amount)}
                      </td>
                      <td className="px-6 py-5 text-[#697386]">
                        {item.method}
                      </td>
                      <td className="px-6 py-5">
                        <Status status={item.status} />
                      </td>
                      <td className="px-6 py-5">
                        {item.status === "Upcoming" ? (
                          <button
                            onClick={() => openConfirmation(item)}
                            className="whitespace-nowrap text-[9px] font-semibold text-[#94702B] hover:text-[#0B162C]"
                          >
                            Simulate <ArrowRight size={12} className="ml-1 inline" />
                          </button>
                        ) : (
                          <span className="text-[9px] text-[#697386]">
                            {item.status === "Completed" ? "Recorded" : "View"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredRepayments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center">
                        <Receipt
                          size={25}
                          className="mx-auto text-[#94702B]"
                        />
                        <p className="mt-3 text-[11px] font-semibold text-[#0B162C]">
                          No repayment records found.
                        </p>
                        <p className="mt-1 text-[10px] text-[#697386]">
                          Change your filters or search terms.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#E5DED2] px-6 py-4 text-[9px] text-[#697386]">
              Showing {filteredRepayments.length} of {repayments.length} synthetic records.
            </div>
          </section>

          {/* Progressive lending */}
          <section className="grid gap-5 xl:grid-cols-[1fr_0.75fr]">
            <div className="border border-[#E5DED2] bg-white p-6 sm:p-7">
              <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
                Progressive lending
              </p>
              <h2
                className="mt-3 text-[21px] font-semibold text-[#0B162C]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Repayment unlocks progress.
              </h2>
              <p className="mt-2 text-[10px] leading-5 text-[#697386]">
                Conditional disbursements depend on backend eligibility
                checks and lender authorisation.
              </p>

              <div className="mt-7 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center bg-[#E8F1E9] text-[#1B6B4A]">
                    <CheckCircle2 size={19} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-[11px] font-semibold text-[#0B162C]">
                        Initial tranche
                      </p>
                      <p className="text-[11px] font-semibold text-[#0B162C]">
                        {money(50000)}
                      </p>
                    </div>
                    <p className="mt-1 text-[9px] text-[#697386]">
                      Illustrative first disbursement.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center bg-[#F8F1E2] text-[#94702B]">
                    <Clock3 size={19} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-[11px] font-semibold text-[#0B162C]">
                        Repayment milestone
                      </p>
                      <p className="text-[9px] font-semibold text-[#94702B]">
                        Awaiting confirmation
                      </p>
                    </div>
                    <p className="mt-1 text-[9px] text-[#697386]">
                      Repayment conditions must be checked by the backend.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center border border-[#E5DED2] bg-white text-[#9A9FA8]">
                    <Landmark size={19} />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-[11px] font-semibold text-[#0B162C]">
                        Conditional tranche
                      </p>
                      <p className="text-[11px] font-semibold text-[#0B162C]">
                        {money(50000)}
                      </p>
                    </div>
                    <p className="mt-1 text-[9px] text-[#697386]">
                      Awaiting eligibility and lender authorisation.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border border-[#D9D0BE] bg-[#F4EFE6] p-6 sm:p-7">
              <LockKeyhole size={22} className="text-[#94702B]" />
              <h3
                className="mt-5 text-[20px] font-semibold leading-tight text-[#0B162C]"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Secure by design.
              </h3>
              <p className="mt-3 text-[10px] leading-6 text-[#697386]">
                Real repayment transactions should be processed through
                secure backend payment workflows. This interface does
                not collect card or bank credentials.
              </p>
              <div className="mt-6 border-t border-[#DCD4C7] pt-5">
                <div className="flex items-center gap-2 text-[#1B6B4A]">
                  <ShieldCheck size={16} />
                  <span className="text-[10px] font-semibold">
                    Backend-verified records
                  </span>
                </div>
                <p className="mt-2 text-[9px] leading-5 text-[#697386]">
                  Live repayment events and audit details will be
                  displayed only when received from the platform.
                </p>
              </div>
            </div>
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

      {/* Demo repayment confirmation modal */}
      {confirmationOpen && selectedRepayment && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B162C]/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setConfirmationOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="repayment-modal-title"
            className="w-full max-w-[440px] border border-[#E5DED2] bg-[#FCF9F4] p-6 sm:p-8"
          >
            <div className="flex items-center justify-between">
              <div className="grid h-11 w-11 place-items-center bg-[#F4EFE6] text-[#94702B]">
                <Wallet size={21} />
              </div>
              <button
                onClick={() => setConfirmationOpen(false)}
                aria-label="Close confirmation"
                className="text-[#697386] hover:text-[#0B162C]"
              >
                <X size={19} />
              </button>
            </div>

            <p className="mt-6 text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
              Demonstration only
            </p>

            <h2
              id="repayment-modal-title"
              className="mt-3 text-[22px] font-semibold text-[#0B162C]"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Simulate a repayment?
            </h2>

            <p className="mt-3 text-[11px] leading-6 text-[#697386]">
              This action will mark the selected sample repayment as
              completed in local page state. It will not transfer money,
              call a payment gateway or update a backend record.
            </p>

            <div className="mt-6 border border-[#E5DED2] bg-white p-4">
              <div className="flex justify-between text-[10px]">
                <span className="text-[#697386]">Repayment ID</span>
                <span className="font-semibold text-[#0B162C]">
                  {selectedRepayment.id}
                </span>
              </div>
              <div className="mt-4 flex justify-between text-[10px]">
                <span className="text-[#697386]">Amount</span>
                <span className="text-[16px] font-semibold text-[#0B162C]">
                  {money(selectedRepayment.amount)}
                </span>
              </div>
              <div className="mt-4 flex justify-between text-[10px]">
                <span className="text-[#697386]">Date</span>
                <span className="font-semibold text-[#0B162C]">
                  {selectedRepayment.date}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                onClick={() => setConfirmationOpen(false)}
                className="flex-1 border border-[#DCD4C7] px-4 py-3 text-[10px] font-semibold text-[#697386] hover:bg-[#F4EFE6]"
              >
                Cancel
              </button>
              <button
                onClick={handleDemoRepayment}
                className="flex-1 bg-[#0B162C] px-4 py-3 text-[10px] font-semibold text-white hover:bg-[#132240]"
              >
                Confirm demo action
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

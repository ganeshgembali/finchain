
"use client";

import { useMemo, useState } from "react";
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
  Search,
  Plus,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  IndianRupee,
  BriefcaseBusiness,
  X,
  ChevronRight,
  FileCheck2,
  Menu,
} from "lucide-react";

type ApplicationStatus =
  | "Approved"
  | "Under review"
  | "Submitted"
  | "Action required"
  | "Rejected";

type Application = {
  id: string;
  business: string;
  purpose: string;
  requestedAmount: number;
  approvedAmount: number | null;
  tenure: number;
  status: ApplicationStatus;
  completion: number;
  submitted: string;
  updated: string;
  stage: string;
  description: string;
  nextAction: string;
};

const initialApplications: Application[] = [
  {
    id: "UF-APP-2026-001",
    business: "Sri Lakshmi Traders",
    purpose: "Working Capital",
    requestedAmount: 150000,
    approvedAmount: 100000,
    tenure: 12,
    status: "Approved",
    completion: 100,
    submitted: "05 Dec 2026",
    updated: "12 Dec 2026",
    stage: "Application approved",
    description: "The lender has completed the review and recorded an approval decision.",
    nextAction: "Review the loan agreement and disbursement details.",
  },
  {
    id: "UF-APP-2026-002",
    business: "Sri Lakshmi Traders",
    purpose: "Inventory Purchase",
    requestedAmount: 200000,
    approvedAmount: null,
    tenure: 18,
    status: "Under review",
    completion: 80,
    submitted: "14 Dec 2026",
    updated: "17 Dec 2026",
    stage: "Lender assessment",
    description: "Your application is being assessed by the lender.",
    nextAction: "Wait for the lender's assessment.",
  },
  {
    id: "UF-APP-2026-003",
    business: "Sri Lakshmi Traders",
    purpose: "Equipment Purchase",
    requestedAmount: 75000,
    approvedAmount: null,
    tenure: 12,
    status: "Action required",
    completion: 55,
    submitted: "16 Dec 2026",
    updated: "17 Dec 2026",
    stage: "Document submission",
    description: "Some supporting information is required before the application can proceed.",
    nextAction: "Review and submit the missing documents.",
  },
  {
    id: "UF-APP-2026-004",
    business: "Sri Lakshmi Traders",
    purpose: "Business Expansion",
    requestedAmount: 300000,
    approvedAmount: null,
    tenure: 24,
    status: "Submitted",
    completion: 35,
    submitted: "18 Dec 2026",
    updated: "18 Dec 2026",
    stage: "Application submitted",
    description: "Your application has been submitted and is waiting for initial review.",
    nextAction: "Your application is waiting for initial review.",
  },
  {
    id: "UF-APP-2026-005",
    business: "Sri Lakshmi Traders",
    purpose: "Short-term Business Loan",
    requestedAmount: 50000,
    approvedAmount: null,
    tenure: 6,
    status: "Rejected",
    completion: 100,
    submitted: "20 Nov 2026",
    updated: "25 Nov 2026",
    stage: "Decision recorded",
    description: "The lender has recorded a decision not to approve this application.",
    nextAction: "Contact the lender for clarification about the decision.",
  },
  {
    id: "UF-APP-2026-006",
    business: "Sri Lakshmi Traders",
    purpose: "Business Equipment",
    requestedAmount: 125000,
    approvedAmount: 125000,
    tenure: 18,
    status: "Approved",
    completion: 100,
    submitted: "02 Dec 2026",
    updated: "16 Dec 2026",
    stage: "Application approved",
    description: "The lender has approved the requested loan amount.",
    nextAction: "Review your loan agreement and repayment schedule.",
  },
];

const filters = [
  "All",
  "Approved",
  "Under review",
  "Submitted",
  "Action required",
  "Rejected",
];

const statusStyles: Record<ApplicationStatus, string> = {
  Approved: "border-[#D2E8DA] bg-[#E8F3EC] text-[#26734E]",
  "Under review": "border-[#F0E1BF] bg-[#FFF5E4] text-[#9A6B1D]",
  Submitted: "border-[#DCE5F0] bg-[#EEF3F9] text-[#526C8C]",
  "Action required": "border-[#F0D6CF] bg-[#FCECE8] text-[#AE5949]",
  Rejected: "border-[#E8D5D5] bg-[#F8EEEE] text-[#A64F4F]",
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const Icon =
    status === "Approved"
      ? CheckCircle2
      : status === "Under review"
        ? Clock3
        : status === "Rejected"
          ? XCircle
          : status === "Action required"
            ? AlertCircle
            : FileText;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-semibold ${statusStyles[status]}`}>
      <Icon size={13} />
      {status}
    </span>
  );
}

export default function ApplicationsPage() {
  const [applications] = useState<Application[]>(initialApplications);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filter applications by status AND search query.
  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const matchesSearch = [
        application.id,
        application.business,
        application.purpose,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

      const matchesStatus =
        activeFilter === "All" || application.status === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, searchQuery, activeFilter]);

  const totalApplications = applications.length;
  const approvedCount = applications.filter((a) => a.status === "Approved").length;
  const pendingCount = applications.filter(
    (a) => a.status === "Submitted" || a.status === "Under review"
  ).length;
  const actionRequiredCount = applications.filter(
    (a) => a.status === "Action required"
  ).length;

  const totalRequested = applications.reduce(
    (sum, a) => sum + a.requestedAmount,
    0
  );

  const totalApproved = applications.reduce(
    (sum, a) => sum + (a.approvedAmount ?? 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#17243B]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FFFEFC] transition-transform duration-300 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
          <div className="flex h-[86px] items-center gap-3 border-b border-[#EDE7DD] px-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-[#D7B66E]">
              <ShieldCheck size={23} />
            </div>
            <div>
              <h1 className="text-[19px] font-bold text-[#0B162C]">UdyamFlow</h1>
              <p className="text-[10px] tracking-[2px] text-[#9A896A]">FINANCIAL TRUST</p>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="ml-auto lg:hidden" aria-label="Close menu">
              <X size={19} />
            </button>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A29A8C]">
              Workspace
            </p>
            <nav className="space-y-1">
              {[
                { label: "Dashboard", href: "/borrower", icon: LayoutDashboard },
                { label: "My Applications", href: "/borrower/applications", icon: FileText, active: true },
                { label: "My Loans", href: "/borrower/loans", icon: Wallet },
                { label: "Repayments", href: "/borrower/repayments", icon: CreditCard },
                { label: "Documents", href: "/borrower/documents", icon: FolderOpen },
                { label: "Trust Passport", href: "/borrower/passport", icon: ShieldCheck },
              ].map((item) => {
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
              <p className="mt-3 text-sm font-semibold">Your financial journey</p>
              <p className="mt-1 text-xs leading-5 text-[#7C8490]">
                Track every application stage and stay informed about your lending progress.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-3 border-t border-[#EDE7DD] pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DFD0] text-sm font-bold text-[#735B35]">KS</div>
              <div>
                <p className="text-sm font-semibold">Borrower Account</p>
                <p className="text-xs text-[#9299A5]">Business owner</p>
              </div>
              <ChevronDown size={16} className="ml-auto text-[#9299A5]" />
            </div>
          </div>
        </aside>

        {/* MAIN AREA */}
        <section className="min-w-0 flex-1">

          {/* TOPBAR */}
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md md:px-9">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden" aria-label="Open menu">
                <Menu size={21} />
              </button>
              <div>
                <p className="text-xs text-[#9299A5]">Borrower workspace / Applications</p>
                <h2 className="mt-0.5 text-lg font-semibold">My Applications</h2>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button className="relative rounded-full border border-[#E5DED2] bg-white p-2.5 text-[#697386]" aria-label="Notifications">
                <Bell size={17} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8DFD0] text-xs font-bold text-[#735B35]">KS</div>
                <span className="text-sm font-medium">My Account</span>
                <ChevronDown size={15} className="text-[#9299A5]" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">

            {/* PAGE HEADING */}
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">
                  <span className="h-px w-7 bg-[#C59B43]" />
                  Your lending journey
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">
                  My <span className="text-[#C59B43]">Applications</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#7B8492]">
                  Track your submitted loan applications, check approval progress, view tenure details and stay updated.
                </p>
              </div>
              <Link href="/borrower/applications/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#172B4B]">
                <Plus size={17} /> New application
              </Link>
            </div>

            {/* DEMO NOTICE */}
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-[#A47C35]" />
              <p className="text-xs leading-5 text-[#776747]">
                <strong className="text-[#6E542B]">Demo environment.</strong>{" "}
                These are illustrative application records. Actual statuses, approval decisions, amounts and tenure must come from your backend.
              </p>
            </div>

            {/* SUMMARY CARDS */}
            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Total applications", value: totalApplications, note: "All applications", icon: FileText, color: "text-[#9B783A]", bg: "bg-[#F3EFE8]" },
                { label: "Approved", value: approvedCount, note: "Approval decisions recorded", icon: CheckCircle2, color: "text-[#26734E]", bg: "bg-[#EAF3EC]" },
                { label: "In progress", value: pendingCount, note: "Submitted or under review", icon: Clock3, color: "text-[#9A6B1D]", bg: "bg-[#FBF3E4]" },
                { label: "Action required", value: actionRequiredCount, note: "Needs your attention", icon: AlertCircle, color: "text-[#AE5949]", bg: "bg-[#FBECE8]" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl border border-[#E8E0D5] bg-white p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#818A98]">{item.label}</span>
                      <div className={`rounded-xl p-2.5 ${item.bg} ${item.color}`}><Icon size={18} /></div>
                    </div>
                    <p className="mt-4 text-3xl font-semibold">{item.value.toString().padStart(2, "0")}</p>
                    <p className="mt-1 text-xs text-[#9299A5]">{item.note}</p>
                  </div>
                );
              })}
            </div>

            {/* AMOUNT SUMMARY */}
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#818A98]">Total requested amount</p>
                    <p className="mt-3 text-2xl font-semibold">{formatCurrency(totalRequested)}</p>
                  </div>
                  <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><IndianRupee size={21} /></div>
                </div>
                <p className="mt-2 text-xs text-[#9299A5]">Combined amount across all applications</p>
              </div>
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#818A98]">Total approved amount</p>
                    <p className="mt-3 text-2xl font-semibold text-[#26734E]">{formatCurrency(totalApproved)}</p>
                  </div>
                  <div className="rounded-xl bg-[#EAF3EC] p-3 text-[#39815B]"><CheckCircle2 size={21} /></div>
                </div>
                <p className="mt-2 text-xs text-[#9299A5]">Combined approved amount only</p>
              </div>
            </div>

            {/* APPLICATION HISTORY */}
            <section className="mt-9">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h2 className="text-xl font-semibold">Application history</h2>
                  <p className="mt-1 text-xs text-[#9299A5]">
                    Select a status to see all applications in that category.
                  </p>
                </div>
                <div className="relative w-full md:max-w-[280px]">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A6B0]" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search application..."
                    className="w-full rounded-xl border border-[#E5DED2] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#C59B43]"
                  />
                </div>
              </div>

              {/* WORKING STATUS FILTERS */}
              <div className="mt-5 flex flex-wrap gap-2">
                {filters.map((filter) => {
                  const count =
                    filter === "All"
                      ? applications.length
                      : applications.filter((app) => app.status === filter).length;

                  return (
                    <button
                      key={filter}
                      onClick={() => setActiveFilter(filter)}
                      className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition ${
                        activeFilter === filter
                          ? "border-[#0B162C] bg-[#0B162C] text-white shadow-sm"
                          : "border-[#E5DED2] bg-white text-[#7B8492] hover:border-[#C59B43] hover:text-[#17243B]"
                      }`}
                    >
                      {filter}
                      <span className={`rounded-full px-2 py-0.5 text-[10px] ${
                        activeFilter === filter
                          ? "bg-white/15 text-white"
                          : "bg-[#F3EFE8] text-[#8B795A]"
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* FILTER RESULT HEADER */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#344057]">
                  {activeFilter === "All" ? "All applications" : `${activeFilter} applications`}
                </p>
                <p className="text-xs text-[#9299A5]">
                  Showing {filteredApplications.length} of {applications.length} applications
                </p>
              </div>

              {/* FILTERED APPLICATION CARDS */}
              <div className="mt-4 space-y-4">
                {filteredApplications.map((application) => (
                  <article key={application.id} className="overflow-hidden rounded-2xl border border-[#E8E0D5] bg-white transition hover:border-[#D6C7A9]">
                    <div className="p-5 md:p-6">
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                        <div className="flex items-start gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]">
                            <BriefcaseBusiness size={21} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold">{application.purpose}</h3>
                              <StatusBadge status={application.status} />
                            </div>
                            <p className="mt-1 text-xs text-[#9299A5]">{application.id}</p>
                            <p className="mt-2 text-xs font-medium text-[#697386]">{application.business}</p>
                          </div>
                        </div>

                        <button onClick={() => setSelectedApplication(application)} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E5DED2] px-4 py-2.5 text-xs font-semibold text-[#697386] hover:border-[#C59B43] hover:text-[#9B783A]">
                          <Eye size={15} /> View details
                        </button>
                      </div>

                      {/* PROGRESS */}
                      <div className="mt-6 rounded-xl bg-[#FAF8F4] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[#344057]">Application completion</p>
                            <p className="mt-1 text-[11px] text-[#9299A5]">Current stage: {application.stage}</p>
                          </div>
                          <span className="text-sm font-bold text-[#9B783A]">{application.completion}%</span>
                        </div>
                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#EAE5DB]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              application.status === "Approved"
                                ? "bg-[#39815B]"
                                : application.status === "Rejected"
                                  ? "bg-[#B86A5C]"
                                  : "bg-[#C59B43]"
                            }`}
                            style={{ width: `${application.completion}%` }}
                          />
                        </div>
                        <div className="mt-3 flex flex-wrap justify-between gap-2 text-[10px] text-[#9299A5]">
                          <span>Application</span>
                          <span>Documents</span>
                          <span>Assessment</span>
                          <span>Decision</span>
                        </div>
                      </div>

                      {/* APPLICATION DETAILS */}
                      <div className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A0A6B0]">Requested amount</p>
                          <p className="mt-2 text-sm font-semibold">{formatCurrency(application.requestedAmount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A0A6B0]">Approved amount</p>
                          <p className="mt-2 text-sm font-semibold text-[#26734E]">
                            {application.approvedAmount !== null
                              ? formatCurrency(application.approvedAmount)
                              : "Not decided"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A0A6B0]">Requested tenure</p>
                          <p className="mt-2 text-sm font-semibold">{application.tenure} months</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A0A6B0]">Submitted on</p>
                          <p className="mt-2 text-sm font-semibold">{application.submitted}</p>
                        </div>
                      </div>

                      {/* NEXT STEP */}
                      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[#EEE9E1] pt-4 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-2">
                          <AlertCircle size={15} className="mt-0.5 shrink-0 text-[#A1844D]" />
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A1844D]">Next step</p>
                            <p className="mt-1 text-xs text-[#697386]">{application.nextAction}</p>
                          </div>
                        </div>
                        <button onClick={() => setSelectedApplication(application)} className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[#9B783A] hover:text-[#735B35]">
                          Track application <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}

                {filteredApplications.length === 0 && (
                  <div className="rounded-2xl border border-[#E8E0D5] bg-white px-5 py-14 text-center">
                    <Search size={28} className="mx-auto text-[#B5A88F]" />
                    <p className="mt-3 text-sm font-semibold text-[#344057]">No applications found</p>
                    <p className="mt-1 text-xs text-[#9299A5]">
                      There are no applications matching this status or search.
                    </p>
                    <button
                      onClick={() => {
                        setActiveFilter("All");
                        setSearchQuery("");
                      }}
                      className="mt-4 rounded-xl bg-[#0B162C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172B4B]"
                    >
                      Show all applications
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* APPLICATION JOURNEY */}
            <section className="mt-9 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
              <h2 className="text-lg font-semibold">How your application progresses</h2>
              <p className="mt-1 text-xs text-[#9299A5]">Understand the typical stages of a lending application.</p>

              <div className="mt-7 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { title: "Application submitted", detail: "Your funding request is received.", icon: FileText },
                  { title: "Document verification", detail: "Supporting documents are reviewed.", icon: FileCheck2 },
                  { title: "Lender assessment", detail: "The lender evaluates your application.", icon: Clock3 },
                  { title: "Final decision", detail: "Approval or rejection is recorded.", icon: CheckCircle2 },
                ].map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title}>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]">
                        <Icon size={19} />
                      </div>
                      <p className="mt-4 text-[10px] font-semibold tracking-[1.5px] text-[#B28A3E]">STEP 0{index + 1}</p>
                      <h3 className="mt-2 text-sm font-semibold">{step.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-[#9299A5]">{step.detail}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[11px] text-[#9AA0A9] sm:flex-row">
              <p>© 2026 UdyamFlow. Built on trust and transparency.</p>
              <span className="flex items-center gap-1.5"><ShieldCheck size={13} /> Application tracking workspace</span>
            </footer>
          </div>
        </section>
      </div>

      {/* APPLICATION DETAIL MODAL */}
      {selectedApplication && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B162C]/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedApplication(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E8E0D5] bg-[#FFFEFC] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#A1844D]">Application overview</p>
                <h2 className="mt-2 text-xl font-semibold">{selectedApplication.purpose}</h2>
                <p className="mt-1 text-xs text-[#9299A5]">{selectedApplication.id}</p>
              </div>
              <button onClick={() => setSelectedApplication(null)} className="rounded-lg p-2 text-[#9299A5] hover:bg-[#F5F1E9]" aria-label="Close details">
                <X size={19} />
              </button>
            </div>

            <div className="mt-5">
              <StatusBadge status={selectedApplication.status} />
            </div>

            <div className="mt-5 rounded-xl border border-[#EEE9E1] bg-[#FAF8F4] p-4">
              <div className="flex justify-between gap-4">
                <span className="text-xs text-[#9299A5]">Application completion</span>
                <span className="text-xs font-bold text-[#9B783A]">{selectedApplication.completion}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EAE5DB]">
                <div className="h-full rounded-full bg-[#C59B43]" style={{ width: `${selectedApplication.completion}%` }} />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              {[
                ["Business", selectedApplication.business],
                ["Purpose", selectedApplication.purpose],
                ["Requested amount", formatCurrency(selectedApplication.requestedAmount)],
                ["Approved amount", selectedApplication.approvedAmount !== null ? formatCurrency(selectedApplication.approvedAmount) : "Not decided"],
                ["Requested tenure", `${selectedApplication.tenure} months`],
                ["Submitted", selectedApplication.submitted],
                ["Last updated", selectedApplication.updated],
                ["Current stage", selectedApplication.stage],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-[#EEE9E1] p-3">
                  <p className="text-[10px] text-[#9299A5]">{label}</p>
                  <p className="mt-2 break-words text-xs font-semibold text-[#344057]">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] p-4">
              <p className="text-xs font-semibold text-[#6E542B]">Current update</p>
              <p className="mt-2 text-xs leading-5 text-[#80683C]">{selectedApplication.description}</p>
              <p className="mt-3 text-xs font-semibold text-[#6E542B]">Next step</p>
              <p className="mt-1 text-xs leading-5 text-[#80683C]">{selectedApplication.nextAction}</p>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button onClick={() => setSelectedApplication(null)} className="flex-1 rounded-xl border border-[#E5DED2] px-4 py-3 text-sm font-medium text-[#657084] hover:bg-[#F8F5EF]">
                Close
              </button>
              <Link href="/borrower/documents" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#172B4B]">
                View documents <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

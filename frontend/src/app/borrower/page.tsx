"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarClock, CheckCircle2, CircleAlert, FilePlus2, Files, IndianRupee, WalletCards, type LucideIcon } from "lucide-react";
import { useAuth } from "../../components/auth/AuthProvider";
import { useBorrowerWorkspace } from "../../lib/borrower/useBorrowerWorkspace";
import type { LoanRecord } from "../../lib/api/udyamflow";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);
const date = (value?: string) => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

function Metric({ label, value, note, icon: Icon, tone = "gold" }: { label: string; value: string; note: string; icon: LucideIcon; tone?: "gold" | "green" | "blue" }) {
  const tones = { gold: "bg-[#F4EFE3] text-[#98732D]", green: "bg-[#EAF3EC] text-[#387653]", blue: "bg-[#EAF0F7] text-[#42678C]" };
  return <article className="border border-[#E8E2D8] bg-white p-5"><div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-[#758094]">{label}</p><span className={`grid h-9 w-9 place-items-center ${tones[tone]}`}><Icon size={16} /></span></div><p className="mt-4 text-[26px] font-semibold tracking-[-1px] text-[#101C32]">{value}</p><p className="mt-2 text-[9px] text-[#9299A5]">{note}</p></article>;
}

function statusClass(status: string) {
  if (["APPROVED", "ACTIVE", "PAID"].includes(status)) return "border-[#C9DDCF] bg-[#F1F7F2] text-[#276447]";
  if (["REJECTED", "CANCELLED"].includes(status)) return "border-[#E8C9C3] bg-[#FFF5F2] text-[#9F3028]";
  return "border-[#E9DFC9] bg-[#FBF7EF] text-[#81632B]";
}

export default function BorrowerDashboard() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const { workspace, summary, loading, error } = useBorrowerWorkspace(user, isDemoSession, authorizedFetch);
  const loans = workspace?.loans || [];
  const profile = workspace?.profile;
  const pending = Math.max(Number(summary?.pendingApplications ?? 0), loans.filter((loan) => ["PENDING_LENDER_DECISION", "UNDER_REVIEW", "SUBMITTED", "PROCESSING"].includes(loan.status)).length);
  const approved = Math.max(Number(summary?.approvedApplications ?? 0), loans.filter((loan) => loan.status === "APPROVED").length);
  const rejected = Math.max(Number(summary?.rejectedApplications ?? 0), loans.filter((loan) => loan.status === "REJECTED").length);
  const cashFlow = Number(profile?.monthlyRevenue || 0) - Number(profile?.monthlyBusinessExpenses || 0);
  const firstName = user?.name?.split(" ")[0] || "there";

  if (loading && !workspace) return <div className="flex min-h-[420px] items-center justify-center text-[11px] text-[#748094]">Preparing your financial overview…</div>;

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden bg-[#101C32] px-6 py-7 text-white sm:px-8 sm:py-9">
        <div className="relative z-10 max-w-[700px]"><p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#D8BD7B]">Your business finance, in one place</p><h1 className="mt-3 text-[28px] font-semibold tracking-[-1.1px] sm:text-[34px]">Good to see you, {firstName}.</h1><p className="mt-3 max-w-[560px] text-[11px] leading-6 text-[#C5CBD5]">Track applications, understand your business profile and stay prepared for your next funding milestone.</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/borrower/applications/new" className="inline-flex items-center gap-2 bg-[#D8BD7B] px-4 py-3 text-[10px] font-bold text-[#101C32] hover:bg-[#E5CE96]">Start an application <ArrowRight size={13} /></Link><Link href="/borrower/identity" className="inline-flex items-center gap-2 border border-white/25 px-4 py-3 text-[10px] font-semibold text-white hover:bg-white/10">Update business profile</Link></div></div>
        <div className="absolute -right-10 -top-24 h-[330px] w-[330px] rounded-full border border-white/10"/><div className="absolute -right-2 -top-16 h-[270px] w-[270px] rounded-full border border-white/10"/><div className="absolute -bottom-24 right-24 h-[190px] w-[190px] rounded-full bg-[#D8BD7B]/10"/>
      </section>

      {error && <div className="flex items-start gap-2 border border-[#E9DFC9] bg-[#FBF7EF] p-3 text-[10px] leading-5 text-[#81632B]"><CircleAlert size={14} className="mt-0.5 shrink-0" />{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Total applications" value={String(Math.max(Number(summary?.totalApplications ?? 0), loans.length))} note="Across your funding requests" icon={Files} />
        <Metric label="Under review" value={String(pending)} note="Awaiting a lender decision" icon={CalendarClock} tone="blue" />
        <Metric label="Approved" value={String(approved)} note={`${rejected} not approved`} icon={CheckCircle2} tone="green" />
        <Metric label="Monthly cash flow" value={money(cashFlow)} note="Revenue minus business expenses" icon={IndianRupee} />
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <article className="border border-[#E8E2D8] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEAE3] px-5 py-4"><div><h2 className="text-[13px] font-semibold">Recent applications</h2><p className="mt-1 text-[9px] text-[#9299A5]">Your latest funding requests and current status</p></div><Link href="/borrower/applications" className="text-[10px] font-semibold text-[#9A742F]">All applications <ArrowUpRight size={12} className="inline" /></Link></div>
          <div className="divide-y divide-[#F0ECE5]">{loans.slice(0, 4).map((loan: LoanRecord) => <div key={loan.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="text-[9px] font-bold text-[#9A742F]">{loan.loanNumber || loan.id}</p><p className="mt-1 truncate text-[11px] font-semibold">{loan.product?.name || "Business loan"}</p><p className="mt-1 text-[9px] text-[#9299A5]">Applied {date(loan.applicationDate)}</p></div><div className="flex items-center gap-4"><div className="text-right"><p className="text-[11px] font-semibold">{money(loan.requestedAmount)}</p><span className={`mt-1 inline-flex border px-2 py-1 text-[8px] font-bold ${statusClass(loan.status)}`}>{loan.status.replaceAll("_", " ")}</span></div><Link aria-label={`View ${loan.loanNumber || loan.id}`} href={`/borrower/loans?loanId=${encodeURIComponent(loan.id)}`} className="grid h-8 w-8 place-items-center border border-[#E8E2D8] text-[#788294] hover:border-[#D0B46F] hover:text-[#8A6929]"><ArrowRight size={13} /></Link></div></div>)}
            {loans.length === 0 && <div className="px-5 py-12 text-center text-[10px] text-[#8991A0]">Your next funding application will appear here.</div>}
          </div>
        </article>

        <article className="border border-[#E8E2D8] bg-white p-5"><div className="flex items-center justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#9A742F]">Business snapshot</p><h2 className="mt-2 text-[15px] font-semibold">{profile?.businessName || "Your business"}</h2><p className="mt-1 text-[9px] text-[#9299A5]">{String(profile?.businessType || "Business profile").replaceAll("_", " ")} · {profile?.city || "Location not set"}</p></div><BriefcaseBusiness size={18} className="text-[#9A742F]" /></div>
          <div className="mt-5 space-y-4 border-t border-[#EEEAE3] pt-4">{[{ label: "Monthly revenue", value: money(Number(profile?.monthlyRevenue || 0)), width: 100 }, { label: "Business expenses", value: money(Number(profile?.monthlyBusinessExpenses || 0)), width: profile?.monthlyRevenue ? Math.min(100, Number(profile.monthlyBusinessExpenses) / Number(profile.monthlyRevenue) * 100) : 0 }, { label: "Existing EMI", value: money(Number(profile?.existingMonthlyEmi || 0)), width: profile?.monthlyRevenue ? Math.min(100, Number(profile.existingMonthlyEmi) / Number(profile.monthlyRevenue) * 100) : 0 }].map((row) => <div key={row.label}><div className="flex items-center justify-between text-[9px]"><span className="text-[#788294]">{row.label}</span><strong className="text-[#101C32]">{row.value}</strong></div><div className="mt-2 h-1.5 bg-[#F0ECE5]"><div className="h-1.5 bg-[#C4A45D]" style={{ width: `${row.width}%` }} /></div></div>)}</div>
          <div className="mt-5 flex items-center justify-between border-t border-[#EEEAE3] pt-4"><div><p className="text-[9px] text-[#9299A5]">Estimated monthly cash flow</p><p className="mt-1 text-[18px] font-semibold text-[#276447]">{money(cashFlow)}</p></div><Link href="/borrower/identity" className="text-[9px] font-bold text-[#9A742F]">Edit profile <ArrowRight size={11} className="inline" /></Link></div>
        </article>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[{ href: "/borrower/applications/new", label: "Apply for funding", detail: "Explore finance options", icon: FilePlus2 }, { href: "/borrower/loans", label: "Loan portfolio", detail: "Review assessments and status", icon: WalletCards }, { href: "/borrower/documents", label: "Document vault", detail: "Organise business records", icon: Files }, { href: "/borrower/repayments", label: "Repayment planner", detail: "Plan monthly commitments", icon: ArrowDownRight }].map(({ href, label, detail, icon: Icon }) => <Link key={href} href={href} className="flex items-center gap-3 border border-[#E8E2D8] bg-white p-4 transition hover:border-[#C9AD6B] hover:shadow-sm"><span className="grid h-9 w-9 shrink-0 place-items-center bg-[#F4EFE3] text-[#98732D]"><Icon size={16} /></span><span className="min-w-0"><strong className="block text-[10px]">{label}</strong><small className="mt-1 block text-[9px] text-[#9299A5]">{detail}</small></span><ArrowRight size={13} className="ml-auto shrink-0 text-[#9A742F]" /></Link>)}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 border border-[#E8E2D8] bg-[#F1EBDD] px-5 py-4"><div><p className="text-[10px] font-semibold text-[#6D572A]">Keep your profile funding-ready</p><p className="mt-1 text-[9px] text-[#8A7650]">Accurate business details help lenders review your application with better context.</p></div><Link href="/borrower/passport" className="inline-flex items-center gap-2 text-[9px] font-bold text-[#705621]">View trust passport <ArrowRight size={12} /></Link></section>
    </div>
  );
}

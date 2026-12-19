"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, CheckCircle2, ClipboardCopy, Download, Fingerprint, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { useBorrowerWorkspace } from "../../../lib/borrower/useBorrowerWorkspace";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

export default function BorrowerPassportPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const { workspace } = useBorrowerWorkspace(user, isDemoSession, authorizedFetch);
  const [copied, setCopied] = useState(false);
  const profile = workspace?.profile;
  const loans = workspace?.loans || [];
  const summary = useMemo(() => {
    const cashFlow = Number(profile?.monthlyRevenue || 0) - Number(profile?.monthlyBusinessExpenses || 0);
    return {
      cashFlow,
      totalApplications: loans.length,
      approvals: loans.filter((loan) => loan.status === "APPROVED").length,
      pending: loans.filter((loan) => ["PENDING_LENDER_DECISION", "UNDER_REVIEW", "SUBMITTED"].includes(loan.status)).length,
      totalRequested: loans.reduce((sum, loan) => sum + Number(loan.requestedAmount || 0), 0),
    };
  }, [profile, loans]);

  const snapshot = () => ({
    name: user?.name || "Business owner",
    email: user?.email || "",
    businessName: profile?.businessName || "",
    businessType: profile?.businessType || "",
    operatingYears: profile?.yearsOperating ?? null,
    city: profile?.city || "",
    state: profile?.state || "",
    maskedPAN: profile?.panMasked || null,
    maskedGSTIN: profile?.gstinMasked || null,
    monthlyRevenue: profile?.monthlyRevenue || 0,
    monthlyBusinessExpenses: profile?.monthlyBusinessExpenses || 0,
    estimatedMonthlyCashFlow: summary.cashFlow,
    applicationCount: summary.totalApplications,
    approvedApplications: summary.approvals,
    pendingApplications: summary.pending,
    preparedAt: new Date().toISOString(),
  });

  const copySummary = async () => {
    const data = snapshot();
    const text = [
      `UDYAMFLOW BUSINESS PROFILE`,
      `Business: ${data.businessName}`,
      `Type: ${data.businessType.replaceAll("_", " ")}`,
      `Location: ${[data.city, data.state].filter(Boolean).join(", ")}`,
      `Operating years: ${data.operatingYears ?? "Not provided"}`,
      `Monthly revenue: ${money(data.monthlyRevenue)}`,
      `Monthly expenses: ${money(data.monthlyBusinessExpenses)}`,
      `Estimated cash flow: ${money(data.estimatedMonthlyCashFlow)}`,
      `Applications: ${data.applicationCount} · Approved: ${data.approvedApplications} · Pending: ${data.pendingApplications}`,
      `Prepared: ${new Date(data.preparedAt).toLocaleString("en-IN")}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const downloadSnapshot = () => {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = "udyamflow-business-profile.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (!profile) return <div className="py-16 text-center text-[10px] text-[#9299A5]">Preparing your business profile…</div>;

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#9A742F]">Business identity</p><h1 className="mt-3 text-[28px] font-semibold tracking-[-1px]">Financial Trust Passport</h1><p className="mt-2 max-w-[700px] text-[11px] leading-5 text-[#788294]">A concise business profile summary you can review, copy and export for your records.</p></div><div className="flex gap-2"><button onClick={() => void copySummary()} className="inline-flex items-center gap-2 border border-[#E2DCCF] bg-white px-4 py-3 text-[9px] font-bold">{copied ? <CheckCircle2 size={13}/> : <ClipboardCopy size={13}/>} {copied ? "Copied" : "Copy summary"}</button><button onClick={downloadSnapshot} className="inline-flex items-center gap-2 bg-[#101C32] px-4 py-3 text-[9px] font-bold text-white"><Download size={13}/> Export profile</button></div></section>

      <section className="overflow-hidden border border-[#E8E2D8] bg-white">
        <div className="relative overflow-hidden bg-[#101C32] px-6 py-7 text-white sm:px-8"><div className="relative z-10 flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-[#D8BD7B]"><ShieldCheck size={16}/><span className="text-[9px] font-bold uppercase tracking-[.2em]">UdyamFlow · Business identity</span></div><h2 className="mt-4 text-[24px] font-semibold tracking-[-.7px]">{profile.businessName}</h2><p className="mt-2 text-[10px] text-[#C5CBD5]">{String(profile.businessType).replaceAll("_", " ")} · {[profile.city, profile.state].filter(Boolean).join(", ") || "Location not provided"}</p></div><div className="grid h-12 w-12 place-items-center border border-white/20 bg-white/5 text-[#D8BD7B]"><Fingerprint size={22}/></div></div><div className="absolute -right-10 -top-28 h-[270px] w-[270px] rounded-full border border-white/10"/><div className="absolute -right-2 -top-16 h-[200px] w-[200px] rounded-full border border-white/10"/></div>
        <div className="grid gap-0 sm:grid-cols-2 lg:grid-cols-4">{[{ label: "Monthly revenue", value: money(profile.monthlyRevenue) }, { label: "Monthly expenses", value: money(profile.monthlyBusinessExpenses) }, { label: "Estimated cash flow", value: money(summary.cashFlow) }, { label: "Years operating", value: profile.yearsOperating == null ? "Not provided" : `${profile.yearsOperating} years` }].map((item, index) => <div key={item.label} className={`p-5 ${index ? "border-t border-[#EEEAE3] sm:border-l" : ""}`}><p className="text-[8px] uppercase tracking-wider text-[#9299A5]">{item.label}</p><p className="mt-2 text-[16px] font-semibold text-[#101C32]">{item.value}</p></div>)}</div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[{ label: "Applications", value: summary.totalApplications }, { label: "Approved", value: summary.approvals }, { label: "Under review", value: summary.pending }, { label: "Total requested", value: money(summary.totalRequested) }].map((item) => <article key={item.label} className="border border-[#E8E2D8] bg-white p-4"><p className="text-[9px] text-[#9299A5]">{item.label}</p><p className="mt-2 text-[19px] font-semibold">{item.value}</p></article>)}</section>

      <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <article className="border border-[#E8E2D8] bg-white p-5 sm:p-7"><div className="flex items-center gap-2 border-b border-[#EEEAE3] pb-4"><Building2 size={16} className="text-[#9A742F]"/><h2 className="text-[12px] font-semibold">Business profile details</h2></div><div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">{[{ label: "Business name", value: profile.businessName }, { label: "Business structure", value: String(profile.businessType).replaceAll("_", " ") }, { label: "PAN", value: profile.panMasked || "Not provided" }, { label: "GSTIN", value: profile.gstinMasked || "Not provided" }, { label: "Udyam registration", value: String(profile.udyamRegistrationNumber || "Not provided") }, { label: "Operating location", value: [profile.city, profile.state, profile.postalCode].filter(Boolean).join(" · ") || "Not provided" }].map((item) => <div key={item.label}><p className="text-[8px] uppercase tracking-wider text-[#9299A5]">{item.label}</p><p className="mt-1 text-[10px] font-semibold text-[#101C32]">{item.value}</p></div>)}</div><div className="mt-6 flex flex-wrap gap-3 border-t border-[#EEEAE3] pt-5"><Link href="/borrower/identity" className="inline-flex items-center gap-2 bg-[#101C32] px-4 py-3 text-[9px] font-bold text-white">Manage business profile <ArrowRight size={12}/></Link><Link href="/borrower/documents" className="inline-flex items-center gap-2 border border-[#E8E2D8] px-4 py-3 text-[9px] font-bold">Open document vault <ArrowRight size={12}/></Link></div></article>
        <aside className="border border-[#E8E2D8] bg-[#FBF8F1] p-5"><Sparkles size={18} className="text-[#98732D]"/><h2 className="mt-3 text-[13px] font-semibold">A profile, not a credit certificate</h2><p className="mt-2 text-[9px] leading-5 text-[#788294]">This passport summarises the information you have provided and your application history. Masked identity values are not proof of verification, and this page does not issue a bureau score or lender guarantee.</p><div className="mt-5 space-y-3 border-t border-[#E4DCCB] pt-4"><div className="flex items-start gap-2 text-[9px] leading-5 text-[#657084]"><BadgeCheck size={13} className="mt-0.5 shrink-0 text-[#98732D]"/>You control which profile summary you export.</div><div className="flex items-start gap-2 text-[9px] leading-5 text-[#657084]"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-[#98732D]"/>Financial figures are self-declared unless separately verified.</div></div></aside>
      </section>
    </div>
  );
}

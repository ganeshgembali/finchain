"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChartNoAxesCombined, ClipboardList, FileText, Fingerprint, Home, Landmark, ShieldCheck, WalletCards } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "../auth/AuthProvider";
import SignOutButton from "../auth/SignOutButton";

const items: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/borrower", label: "Overview", icon: Home },
  { href: "/borrower/applications", label: "Applications", icon: ClipboardList },
  { href: "/borrower/loans", label: "Loan portfolio", icon: WalletCards },
  { href: "/borrower/identity", label: "Business profile", icon: Fingerprint },
  { href: "/borrower/documents", label: "Documents", icon: FileText },
  { href: "/borrower/repayments", label: "Repayment planner", icon: ChartNoAxesCombined },
  { href: "/borrower/passport", label: "Trust passport", icon: ShieldCheck },
];

export default function BorrowerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#101C32]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-[#E8E2D8] bg-[#FCFBF8] lg:flex">
        <Link href="/borrower" className="flex h-[82px] items-center gap-3 border-b border-[#E8E2D8] px-6">
          <span className="grid h-10 w-10 place-items-center bg-[#101C32] text-[#E8D6A8]"><Landmark size={19} /></span>
          <span className="text-[19px] font-bold tracking-[-.6px]">Udyam<span className="text-[#B68A34]">Flow</span><small className="mt-0.5 block text-[9px] font-medium uppercase tracking-[.18em] text-[#8991A0]">Borrower workspace</small></span>
        </Link>
        <div className="px-4 pt-7">
          <p className="px-3 pb-3 text-[9px] font-bold uppercase tracking-[.18em] text-[#9BA1AB]">Workspace</p>
          <nav className="space-y-1">
            {items.map(({ href, label, icon: Icon }) => {
              const active = href === "/borrower" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
              return <Link key={href} href={href} className={`flex items-center gap-3 px-3 py-3 text-[11px] font-semibold transition ${active ? "bg-[#F1EBDD] text-[#8A6929]" : "text-[#657084] hover:bg-[#F5F2EC] hover:text-[#101C32]"}`}><Icon size={16} strokeWidth={1.8} />{label}{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#B68A34]" />}</Link>;
            })}
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="border border-[#E8E2D8] bg-white p-4">
            <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#F1EBDD] text-[10px] font-bold text-[#8A6929]">{(user?.name || "B").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><div className="min-w-0"><p className="truncate text-[10px] font-semibold">{user?.name || "Borrower"}</p><p className="truncate text-[9px] text-[#8991A0]">{user?.email || "Personal workspace"}</p></div></div>
            <div className="mt-3 flex items-center justify-between border-t border-[#EEEAE3] pt-3"><span className="text-[9px] text-[#8991A0]">Account secured</span><ShieldCheck size={14} className="text-[#397B5C]" /></div>
          </div>
          <div className="mt-3 flex items-center justify-between px-2"><Link href="/" className="text-[9px] font-semibold text-[#8991A0] hover:text-[#101C32]">Back to website <ArrowUpRight size={11} className="inline" /></Link><SignOutButton compact /></div>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 border-b border-[#E8E2D8] bg-[#FCFBF8]/95 backdrop-blur">
          <div className="mx-auto flex h-[68px] max-w-[1500px] items-center justify-between px-5 sm:px-8 xl:px-10">
            <div><p className="text-[9px] font-semibold uppercase tracking-[.17em] text-[#9A742F]">Borrower account</p><p className="mt-1 text-[12px] font-semibold">Welcome back, {user?.name?.split(" ")[0] || "there"}</p></div>
            <div className="flex items-center gap-3"><span className="hidden items-center gap-2 border border-[#E8E2D8] bg-white px-3 py-2 text-[9px] text-[#657084] sm:flex"><ShieldCheck size={13} className="text-[#397B5C]" /> Secure workspace</span><span className="hidden text-[9px] font-semibold text-[#788294] md:inline">BORROWER ACCOUNT</span><span className="lg:hidden"><SignOutButton compact /></span></div>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-[#F0ECE5] px-4 py-2 lg:hidden">{items.map(({ href, label, icon: Icon }) => { const active = href === "/borrower" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`); return <Link key={href} href={href} className={`flex shrink-0 items-center gap-2 px-3 py-2 text-[9px] font-semibold ${active ? "bg-[#F1EBDD] text-[#8A6929]" : "text-[#657084]"}`}><Icon size={13} />{label}</Link>; })}</nav>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">{children}</main>
        <footer className="mx-auto max-w-[1500px] px-5 pb-7 text-[9px] text-[#9BA1AB] sm:px-8 xl:px-10">© {new Date().getFullYear()} UdyamFlow · Empowering small business finance</footer>
      </div>
    </div>
  );
}

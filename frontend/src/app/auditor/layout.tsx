
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  Files,
  ClipboardList,
  Fingerprint,
  ArrowLeftRight,
  Settings,
  Menu,
  X,
  Bell,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";
import ProtectedRoute from "../../components/auth/ProtectedRoute";

const navItems = [
  { label: "Overview", href: "/auditor", icon: LayoutDashboard },
  { label: "Loans", href: "/auditor/loans", icon: Files },
  { label: "Audit Logs", href: "/auditor/audit-logs", icon: ClipboardList },
  { label: "Verification", href: "/auditor/verification", icon: Fingerprint },
  { label: "Transactions", href: "/auditor/transactions", icon: ArrowLeftRight },
  { label: "Settings", href: "/auditor/settings", icon: Settings },
];

export default function AuditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <ProtectedRoute requiredRole="AUDITOR">
    <div className="min-h-screen bg-[#FCF9F4] text-[#17243B]">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FFFEFC] transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[86px] items-center gap-3 border-b border-[#EDE7DD] px-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-[#D7B66E]">
            <ShieldCheck size={23} />
          </div>
          <div>
            <h1 className="text-[19px] font-bold tracking-tight text-[#0B162C]">
              UdyamFlow
            </h1>
            <p className="text-[10px] tracking-[2px] text-[#9A896A]">
              FINANCIAL TRUST
            </p>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto p-2 lg:hidden"
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A29A8C]">
            Auditor workspace
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/auditor"
                  ? pathname === "/auditor"
                  : pathname === item.href ||
                    pathname.startsWith(item.href + "/");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] transition ${
                    active
                      ? "border border-[#E9DFC9] bg-[#F5EFE3] font-semibold text-[#17243B]"
                      : "text-[#737C8B] hover:bg-[#F8F5EF]"
                  }`}
                >
                  <Icon
                    size={18}
                    className={active ? "text-[#B28A3E]" : "text-[#9299A5]"}
                  />
                  {item.label}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-[#E9E0D2] bg-[#F8F4EC] p-4">
            <ShieldCheck size={21} className="text-[#9B783A]" />
            <p className="mt-3 text-sm font-semibold text-[#17243B]">
              Independent oversight
            </p>
            <p className="mt-1 text-xs leading-5 text-[#7C8490]">
              Review records and verify audit evidence without changing loan
              decisions.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3 border-t border-[#EDE7DD] pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DFD0] text-sm font-bold text-[#735B35]">
              AU
            </div>
            <div>
              <p className="text-sm font-semibold text-[#17243B]">
                Auditor Account
              </p>
              <p className="text-xs text-[#9299A5]">Read-only access</p>
            </div>
            <ChevronDown size={16} className="ml-auto text-[#9299A5]" />
          </div>
        </div>
      </aside>

      <div className="min-w-0 lg:ml-[260px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md md:px-9">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs text-[#9299A5]">UdyamFlow / Auditor</p>
              <h2 className="mt-0.5 text-lg font-semibold text-[#17243B]">
                Auditor Workspace
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-3 md:gap-5">
            <span className="hidden rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] font-semibold text-[#92713A] sm:inline-flex">
              READ ONLY
            </span>
            <button
              className="relative rounded-full border border-[#E5DED2] bg-white p-2.5 text-[#697386]"
              aria-label="Notifications"
            >
              <Bell size={17} />
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8DFD0] text-xs font-bold text-[#735B35]">
                AU
              </div>
              <span className="text-sm font-medium text-[#39445A]">
                Auditor
              </span>
            </div>
          </div>
        </header>

        {children}
      </div>
    </div>
    </ProtectedRoute>
  );
}

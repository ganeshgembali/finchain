
"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ChevronRight,
  FileCheck2,
  Files,
  LayoutDashboard,
  Landmark,
  Menu,
  PanelLeftClose,
  WalletCards,
  X,
} from "lucide-react";

interface LenderDashboardShellProps {
  children: ReactNode;
  userName?: string;
}

const navigation = [
  {
    label: "OVERVIEW",
    items: [
      {
        title: "Dashboard",
        href: "/lender/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "APPLICATIONS",
    items: [
      {
        title: "All applications",
        href: "/lender/applications",
        icon: Files,
      },
    ],
  },
  {
    label: "LOAN MANAGEMENT",
    items: [
      {
        title: "Disbursements",
        href: "/lender/disbursements",
        icon: WalletCards,
      },
      {
        title: "Repayments",
        href: "/lender/repayments",
        icon: FileCheck2,
      },
    ],
  },
];

export default function LenderDashboardShell({
  children,
  userName,
}: LenderDashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle =
    pathname === "/lender/dashboard"
      ? "Overview"
      : pathname.startsWith("/lender/applications")
        ? "Applications"
        : pathname.startsWith("/lender/disbursements")
          ? "Disbursement management"
          : pathname.startsWith("/lender/repayments")
            ? "Repayment monitoring"
            : "Lender workspace";

  function renderSidebar() {
    return (
      <>
        {/* Brand */}

        <Link
          href="/lender/dashboard"
          className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6"
        >
          <span className="grid h-9 w-9 place-items-center bg-[#C59B43] text-[#0B162C]">
            <Landmark size={19} />
          </span>

          <span className="font-display text-[19px] font-semibold text-white">
            Udyam<span className="text-[#E8D5A7]">Flow</span>
          </span>

          <span className="ml-auto hidden text-[#8998AE] xl:block">
            <PanelLeftClose size={17} />
          </span>
        </Link>

        {/* Workspace identity */}

        <div className="mx-4 mt-6 border border-white/10 bg-white/[0.04] p-4">
          <p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#C59B43]">
            Current workspace
          </p>

          <div className="mt-3 flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center bg-[#263957] text-[#E8D5A7]">
              <Landmark size={17} />
            </span>

            <div>
              <p className="text-[12px] font-semibold text-white">
                Lender account
              </p>

              <p className="mt-1 text-[10px] text-[#AEB9CA]">
                Lender workspace
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}

        <nav className="mt-7 flex-1 space-y-7 px-4">
          {navigation.map((group) => (
            <div key={group.label}>
              <p className="mb-3 px-3 text-[9px] font-bold tracking-[.16em] text-[#8190A7]">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  const active =
                    item.href === "/lender/dashboard"
                      ? pathname === item.href
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center gap-3 border-l-2 px-3 py-3 text-[12px] font-medium transition ${
                        active
                          ? "border-[#C59B43] bg-white/[0.08] text-[#E8D5A7]"
                          : "border-transparent text-[#B8C1D0] hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <Icon
                        size={17}
                        strokeWidth={1.7}
                        className={
                          active
                            ? "text-[#E8D5A7]"
                            : "text-[#8998AE] group-hover:text-white"
                        }
                      />

                      {item.title}

                      {active && (
                        <ChevronRight
                          size={14}
                          className="ml-auto"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar bottom */}

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 px-2">
            <span className="grid h-9 w-9 place-items-center bg-[#263957] text-[12px] font-bold text-[#E8D5A7]">
              {(userName?.trim().charAt(0) || "L").toUpperCase()}
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-white">
                {userName || "Lender"}
              </p>

              <p className="mt-1 text-[10px] text-[#8998AE]">
                Lender
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] lg:flex">
      {/* Mobile overlay */}

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[#0B162C]/50 lg:hidden"
        />
      )}

      {/* Sidebar */}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#0B162C] transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="absolute right-4 top-6 text-[#AEB9CA] lg:hidden"
        >
          <X size={20} />
        </button>

        {renderSidebar()}
      </aside>

      {/* Main workspace */}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md sm:px-8">

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="grid h-9 w-9 place-items-center border border-[#E5DED2] text-[#0B162C] lg:hidden"
            >
              <Menu size={19} />
            </button>

            <div>
              <p className="text-[10px] font-medium text-[#8992A1]">
                Lender workspace
              </p>

              <h1 className="mt-1 font-display text-[17px] font-semibold tracking-[-.4px]">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden border-r border-[#E5DED2] pr-4 text-right sm:block">
              <p className="text-[11px] font-semibold text-[#0B162C]">
                {userName || "Lender"}
              </p>

              <p className="mt-1 text-[10px] text-[#8992A1]">
                Lender account
              </p>
            </div>

            <div className="grid h-9 w-9 place-items-center border border-[#D8C9A8] bg-[#F2EDE4] font-display text-[12px] font-semibold text-[#9A742F]">
              {(userName?.trim().charAt(0) || "L").toUpperCase()}
            </div>
          </div>

        </header>

        <main className="mx-auto w-full max-w-[1500px] p-5 sm:p-8 lg:p-9">
          {children}
        </main>

      </div>
    </div>
  );
}

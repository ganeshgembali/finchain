"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Landmark, Menu, UserRound, X } from "lucide-react";
import { useAuth } from "./auth/AuthProvider";

// const navigation: [{ label: string, href: string }] = [{}
//   // { label: "About", href: "/about" },
//   // { label: "The challenge", href: "#why" },
//   // { label: "Our approach", href: "#platform" },
//   // { label: "Progressive lending", href: "#progressive" },
//   // { label: "How it works", href: "#how-it-works" },
// ] as const;

const navigation: readonly { label: string; href: string }[] = [] as const;

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isLoading } = useAuth();

  const closeMenu = () => setMenuOpen(false);
  const isAuthenticated = Boolean(user);

  const profileLink = (
    <Link
      href="/dashboard"
      onClick={closeMenu}
      aria-label="Open your UdyamFlow dashboard"
      title={user?.name ? `Dashboard — ${user.name}` : "Open dashboard"}
      className="grid h-10 w-10 place-items-center border border-[#D8D0C4] text-[#0B162C] transition hover:border-[#C59B43] hover:bg-[#F8F5EF] hover:text-[#9A742F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B43] focus-visible:ring-offset-2"
    >
      <UserRound size={19} strokeWidth={1.8} />
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5DED2] bg-[#FCF9F4]/95 backdrop-blur-md">
      <div className="wrap flex h-[76px] items-center justify-between">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label="UdyamFlow home"
          onClick={closeMenu}
        >
          <span className="grid h-9 w-9 place-items-center bg-[#0B162C] text-[#E8D5A7]">
            <Landmark size={19} />
          </span>

          <span className="font-display text-[18px] font-semibold tracking-[-.7px]">
            Udyam<span className="text-[#9A742F]">Flow</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          className="hidden items-center gap-8 md:flex"
          aria-label="Main navigation"
        >
          {navigation.map((item) => (
            <a key={item.href} href={item.href} className="nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop actions: auth links when signed out, profile when signed in */}
        <div className="hidden min-w-[150px] items-center justify-end gap-3 md:flex">
          {!isLoading &&
            (isAuthenticated ? (
              profileLink
            ) : (
              <>
                <Link href="/login" className="nav-link px-3 py-2">
                  Sign in
                </Link>
                <Link href="/register" className="btn-primary !px-4 !py-3">
                  Get started
                  <ArrowUpRight size={15} />
                </Link>
              </>
            ))}
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          {!isLoading && isAuthenticated && profileLink}

          <button
            type="button"
            className="grid h-10 w-10 place-items-center border border-[#D8D0C4] text-[#0B162C] transition hover:border-[#C59B43] hover:bg-[#F8F5EF]"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-[#E5DED2] bg-[#FCF9F4] px-5 py-5 md:hidden"
        >
          <nav
            className="mx-auto flex max-w-xl flex-col gap-4"
            aria-label="Mobile navigation"
          >
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-link py-1"
                onClick={closeMenu}
              >
                {item.label}
              </a>
            ))}

            {!isLoading && (
              <div className="mt-2 flex flex-col gap-3 border-t border-[#E5DED2] pt-4">
                {isAuthenticated ? (
                  <Link
                    href="/dashboard"
                    className="nav-link flex items-center gap-2 py-2"
                    onClick={closeMenu}
                  >
                    <UserRound size={17} />
                    My dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="nav-link py-2"
                      onClick={closeMenu}
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/register"
                      className="btn-primary justify-center"
                      onClick={closeMenu}
                    >
                      Get started
                      <ArrowUpRight size={15} />
                    </Link>
                  </>
                )}
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

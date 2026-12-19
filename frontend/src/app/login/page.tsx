
"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../components/auth/AuthProvider";
import { getAuthErrorMessage } from "../../lib/auth/client";
import { getDashboardPath } from "../../lib/auth/routes";
import { DEMO_ACCOUNTS, DEMO_AUTH_ENABLED } from "../../lib/auth/demo-auth";
import Link from "next/link";
import Navbar from "../../components/Navbar";

import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Store,
} from "lucide-react";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { login } = useAuth();
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");

    setFormMessage("");
    setIsSubmitting(true);

    try {
      const session = await login(email, password);
      router.replace(getDashboardPath(session.user.role));
      router.refresh();
    } catch (error) {
      setFormMessage(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#0B162C]">
      <Navbar />

      <section className="wrap py-10 sm:py-14 lg:py-16">
        <div className="grid overflow-hidden border border-[#E5DED2] bg-white shadow-[0_20px_65px_-40px_rgba(11,22,44,.25)] lg:grid-cols-[.95fr_1.05fr]">

          {/* LEFT PANEL */}

          <div className="relative flex min-h-[570px] flex-col justify-between overflow-hidden bg-[#0B162C] p-7 text-white sm:p-10 lg:p-12">

            {/* Decorative elements */}

            <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full border border-white/10" />

            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-[#C59B43]/20" />

            <div className="relative z-10">

              <div className="flex items-center gap-2">
                <span className="h-px w-8 bg-[#C59B43]" />

                <span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#E8D5A7]">
                  Financial trust platform
                </span>
              </div>

              <h1 className="mt-9 max-w-[470px] font-display text-[36px] font-semibold leading-[1.18] tracking-[-1.5px] sm:text-[43px]">
                One platform.
                <br />

                <span className="text-[#E8D5A7]">
                  One trusted journey.
                </span>
              </h1>

              <p className="mt-6 max-w-[400px] text-[14px] leading-7 text-[#B8C1D0]">
                UdyamFlow brings borrowers, lenders, administrators
                and auditors together through transparent,
                intelligent and accountable lending.
              </p>

            </div>

            {/* Platform journey */}

            <div className="relative z-10 mt-14">

              <p className="mb-5 text-[10px] font-bold uppercase tracking-[.17em] text-[#D8B96F]">
                A connected lending journey
              </p>

              <div className="grid grid-cols-2 gap-3">

                {[
                  {
                    number: "01",
                    title: "Identity",
                    description: "Establish verified identity.",
                    icon: Fingerprint,
                  },
                  {
                    number: "02",
                    title: "Assessment",
                    description: "Understand financial context.",
                    icon: ShieldCheck,
                  },
                  {
                    number: "03",
                    title: "Decision",
                    description: "Keep lenders in control.",
                    icon: Landmark,
                  },
                  {
                    number: "04",
                    title: "Verification",
                    description: "Make records auditable.",
                    icon: CheckCircle2,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.number}
                      className="border border-white/15 bg-white/[0.04] p-4"
                    >

                      <div className="flex items-center justify-between">

                        <span className="text-[10px] font-bold tracking-widest text-[#C59B43]">
                          {item.number}
                        </span>

                        <Icon
                          size={18}
                          className="text-[#E8D5A7]"
                          strokeWidth={1.6}
                        />

                      </div>

                      <h3 className="mt-4 font-display text-[14px] font-semibold">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[11px] leading-5 text-[#AEB9CA]">
                        {item.description}
                      </p>

                    </div>
                  );
                })}

              </div>
            </div>

            {/* Bottom note */}

            <div className="relative z-10 mt-10 flex items-start gap-3 border-t border-white/15 pt-6">

              <LockKeyhole
                size={17}
                className="mt-0.5 shrink-0 text-[#E8D5A7]"
              />

              <p className="max-w-[390px] text-[11px] leading-5 text-[#AEB9CA]">
                Built around explainable assessments, controlled
                lending decisions and verifiable financial records.
              </p>

            </div>

          </div>

          {/* RIGHT PANEL: UNIFIED LOGIN */}

          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12 xl:p-14">

            <div className="mx-auto w-full max-w-[420px]">

              {/* Heading */}

              <div>

                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9A742F]">
                  Welcome back
                </p>

                <h2 className="mt-3 font-display text-[29px] font-semibold tracking-[-1px] sm:text-[34px]">
                  Sign in to UdyamFlow
                </h2>

                <p className="mt-3 text-[13px] leading-6 text-[#697386]">
                  Enter your credentials to access your account
                  and continue where you left off.
                </p>

              </div>

              {/* Form */}

              <form
                onSubmit={handleSubmit}
                className="mt-9 space-y-5"
              >

                {/* Email */}

                <div>

                  <label
                    htmlFor="email"
                    className="mb-2 block text-[12px] font-semibold text-[#0B162C]"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    name="email"
                    ref={emailInputRef}
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    required
                    className="h-[48px] w-full border border-[#DCD5C9] bg-white px-4 text-[13px] text-[#0B162C] outline-none transition placeholder:text-[#A5ACB8] focus:border-[#9A742F] focus:ring-2 focus:ring-[#C59B43]/15"
                  />

                </div>

                {/* Password */}

                <div>

                  <div className="mb-2 flex items-center justify-between">

                    <label
                      htmlFor="password"
                      className="text-[12px] font-semibold text-[#0B162C]"
                    >
                      Password
                    </label>

                    <Link
                      href="/forgot-password"
                      className="text-[11px] font-semibold text-[#9A742F] transition hover:text-[#0B162C]"
                    >
                      Forgot password?
                    </Link>

                  </div>

                  <div className="relative">

                    <input
                      id="password"
                      name="password"
                      ref={passwordInputRef}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      required
                      className="h-[48px] w-full border border-[#DCD5C9] bg-white px-4 pr-12 text-[13px] text-[#0B162C] outline-none transition placeholder:text-[#A5ACB8] focus:border-[#9A742F] focus:ring-2 focus:ring-[#C59B43]/15"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      className="absolute right-0 top-0 flex h-[48px] w-12 items-center justify-center text-[#8992A1] transition hover:text-[#0B162C]"
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>

                  </div>

                </div>

                {/* Feedback */}

                {formMessage && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="border border-[#E5DED2] bg-[#F5F1E9] p-3 text-[11px] leading-5 text-[#596477]"
                  >
                    {formMessage}
                  </div>
                )}

                {/* Submit */}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-[50px] w-full items-center justify-center gap-3 bg-[#0B162C] px-5 text-[12px] font-bold text-white transition-all hover:bg-[#1A2D4C] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {isSubmitting ? "Signing in..." : "Sign in"}

                  {!isSubmitting && (
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  )}
                </button>

              </form>

              {DEMO_AUTH_ENABLED && (
                <section className="mt-6 border border-[#E5DED2] bg-[#FCF9F4] p-4" aria-label="Demo login accounts">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-[.14em] text-[#806126]">
                      Demo access
                    </p>
                    <span className="border border-[#E5DED2] bg-white px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#8992A1]">
                      Local testing only
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-[#697386]">
                    Select a role to fill its sample credentials.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {DEMO_ACCOUNTS.map((account) => (
                      <button
                        key={account.role}
                        type="button"
                        onClick={() => {
                          if (emailInputRef.current) emailInputRef.current.value = account.email;
                          if (passwordInputRef.current) passwordInputRef.current.value = account.password;
                          setFormMessage("");
                        }}
                        className="flex min-w-0 flex-col items-start border border-[#E5DED2] bg-white px-3 py-2.5 text-left transition hover:border-[#C59B43] hover:bg-[#F8F5EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B43]"
                      >
                        <span className="text-[11px] font-bold text-[#0B162C]">{account.label}</span>
                        <span className="mt-1 w-full truncate text-[10px] text-[#697386]">{account.email}</span>
                        <span className="mt-0.5 text-[10px] font-medium text-[#9A742F]">{account.password}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Registration */}

              <div className="mt-7 border-t border-[#E5DED2] pt-6 text-center">

                <p className="text-[12px] text-[#697386]">
                  New to UdyamFlow?{" "}

                  <Link
                    href="/register"
                    className="font-bold text-[#9A742F] transition hover:text-[#0B162C]"
                  >
                    Create an account
                  </Link>
                </p>

                <p className="mt-3 text-[10px] leading-5 text-[#8992A1]">
                  Your authorised workspace will be determined
                  automatically after successful authentication.
                </p>

              </div>

              {/* Security note */}

              <div className="mt-8 flex items-center justify-center gap-2 text-[10px] text-[#8992A1]">
                <LockKeyhole size={13} />
                Secure account access
              </div>

            </div>
          </div>

        </div>

        {/* Footer */}

        <div className="mt-7 flex flex-col justify-between gap-2 text-[10px] text-[#8992A1] sm:flex-row">

          <span>
            © 2026 UdyamFlow. Building financial trust.
          </span>

          <span>
            A transparent and accountable lending ecosystem.
          </span>

        </div>

      </section>
    </main>
  );
}

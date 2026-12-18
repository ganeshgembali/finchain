
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";

import {
  Store,
  Landmark,
  FileSearch,
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
  UserRound,
} from "lucide-react";

const roles = [
  {
    id: "borrower",
    title: "Borrower",
    description: "Apply for financing and manage your repayments.",
    detail: "For business owners seeking financial support.",
    icon: Store,
  },
  {
    id: "lender",
    title: "Lender",
    description: "Review loan applications and manage lending decisions.",
    detail: "For financial institutions and lending partners.",
    icon: Landmark,
  },
  {
    id: "auditor",
    title: "Auditor",
    description: "Inspect loan records and verify financial activity.",
    detail: "For authorised audit and verification professionals.",
    icon: FileSearch,
  },
] as const;

type UserRole = (typeof roles)[number]["id"];

export default function RegisterPage() {
  const [selectedRole, setSelectedRole] =
    useState<UserRole>("borrower");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [formMessage, setFormMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(
      formData.get("confirmPassword") ?? ""
    );

    if (password !== confirmPassword) {
      setFormMessage("Your passwords do not match. Please try again.");
      return;
    }

    if (password.length < 8) {
      setFormMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (!fullName || !email) {
      setFormMessage("Please complete all required fields.");
      return;
    }

    // TODO: Connect to POST /auth/register.
    //
    // Proposed registration payload:
    //
    // {
    //   fullName,
    //   email,
    //   password,
    //   requestedRole: selectedRole
    // }
    //
    // Do not send confirmPassword to the backend.
    // The backend must validate the requested role.
    // The backend must reject any attempt to self-register as admin.

    setFormMessage(
      `Your ${selectedRole} registration form is ready. Connect the backend API to complete account creation.`
    );
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#0B162C]">
      <Navbar />

      <section className="wrap py-10 sm:py-14 lg:py-16">

        <div className="grid overflow-hidden border border-[#E5DED2] bg-white shadow-[0_20px_65px_-40px_rgba(11,22,44,.25)] lg:grid-cols-[.9fr_1.1fr]">

          {/* LEFT PANEL */}

          <div className="relative flex flex-col justify-between overflow-hidden bg-[#0B162C] p-7 text-white sm:p-10 lg:p-12">

            {/* Decorative elements */}

            <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full border border-white/10" />

            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-[#C59B43]/20" />

            {/* Brand message */}

            <div className="relative z-10">

              <div className="flex items-center gap-2">
                <span className="h-px w-8 bg-[#C59B43]" />

                <span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#E8D5A7]">
                  Join the ecosystem
                </span>
              </div>

              <h1 className="mt-9 max-w-[450px] font-display text-[36px] font-semibold leading-[1.18] tracking-[-1.5px] sm:text-[43px]">
                Build trust.
                <br />

                <span className="text-[#E8D5A7]">
                  Unlock potential.
                </span>
              </h1>

              <p className="mt-6 max-w-[390px] text-[14px] leading-7 text-[#B8C1D0]">
                Join UdyamFlow and become part of a more transparent,
                intelligent and accountable financial ecosystem.
              </p>

            </div>

            {/* Role information */}

            <div className="relative z-10 mt-14">

              <p className="mb-5 text-[10px] font-bold uppercase tracking-[.17em] text-[#D8B96F]">
                Three ways to participate
              </p>

              <div className="space-y-3">

                {roles.map((role, index) => {
                  const Icon = role.icon;

                  return (
                    <div
                      key={role.id}
                      className="flex items-start gap-4 border border-white/15 bg-white/[0.04] p-4"
                    >

                      <div className="grid h-10 w-10 shrink-0 place-items-center border border-[#C59B43]/40 text-[#E8D5A7]">
                        <Icon size={19} strokeWidth={1.6} />
                      </div>

                      <div>

                        <div className="flex items-center gap-2">

                          <span className="text-[10px] font-bold tracking-widest text-[#C59B43]">
                            0{index + 1}
                          </span>

                          <h3 className="font-display text-[13px] font-semibold">
                            {role.title}
                          </h3>

                        </div>

                        <p className="mt-1 text-[11px] leading-5 text-[#AEB9CA]">
                          {role.detail}
                        </p>

                      </div>

                    </div>
                  );
                })}

              </div>
            </div>

            {/* Admin notice */}

            <div className="relative z-10 mt-10 flex items-start gap-3 border-t border-white/15 pt-6">

              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-[#E8D5A7]"
              />

              <div>
                <p className="text-[12px] font-semibold text-white">
                  Controlled administrator access
                </p>

                <p className="mt-1 max-w-[350px] text-[11px] leading-5 text-[#AEB9CA]">
                  Administrator accounts are created manually
                  by the UdyamFlow team. Public registration is
                  not available for this role.
                </p>
              </div>

            </div>

          </div>

          {/* RIGHT PANEL: REGISTRATION FORM */}

          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">

            <div className="mx-auto w-full max-w-[480px]">

              {/* Heading */}

              <div>

                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9A742F]">
                  Create your account
                </p>

                <h2 className="mt-3 font-display text-[29px] font-semibold tracking-[-1px] sm:text-[34px]">
                  Get started with UdyamFlow
                </h2>

                <p className="mt-3 text-[13px] leading-6 text-[#697386]">
                  Select your role and provide your details
                  to create an account.
                </p>

              </div>

              <form
                onSubmit={handleSubmit}
                className="mt-8 space-y-5"
              >

                {/* Role selection */}

                <div>

                  <div className="mb-3 flex items-center justify-between">

                    <label className="text-[12px] font-bold text-[#0B162C]">
                      I want to join as
                    </label>

                    <span className="text-[10px] text-[#8992A1]">
                      Select one
                    </span>

                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-3">

                    {roles.map((role) => {
                      const Icon = role.icon;
                      const isSelected = selectedRole === role.id;

                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => {
                            setSelectedRole(role.id);
                            setFormMessage("");
                          }}
                          aria-pressed={isSelected}
                          className={`relative flex min-h-[105px] flex-col items-center justify-center gap-2 border px-2 py-4 text-center transition-all duration-200 ${
                            isSelected
                              ? "border-[#0B162C] bg-[#F5F1E9] ring-1 ring-[#0B162C]"
                              : "border-[#E5DED2] bg-white hover:border-[#C59B43]"
                          }`}
                        >

                          <Icon
                            size={20}
                            strokeWidth={1.7}
                            className={
                              isSelected
                                ? "text-[#9A742F]"
                                : "text-[#697386]"
                            }
                          />

                          <span className="text-[11px] font-bold text-[#0B162C] sm:text-[12px]">
                            {role.title}
                          </span>

                          {isSelected && (
                            <CheckCircle2
                              size={13}
                              className="absolute right-2 top-2 text-[#1B6B4A]"
                            />
                          )}

                        </button>
                      );
                    })}

                  </div>

                  <p className="mt-2 text-[10px] leading-5 text-[#8992A1]">
                    {roles.find((role) => role.id === selectedRole)?.description}
                  </p>

                </div>

                {/* Full name */}

                <div>

                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-[12px] font-semibold text-[#0B162C]"
                  >
                    Full name
                  </label>

                  <div className="relative">

                    <UserRound
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8992A1]"
                    />

                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      required
                      maxLength={100}
                      className="h-[48px] w-full border border-[#DCD5C9] bg-white pl-11 pr-4 text-[13px] text-[#0B162C] outline-none transition placeholder:text-[#A5ACB8] focus:border-[#9A742F] focus:ring-2 focus:ring-[#C59B43]/15"
                    />

                  </div>

                </div>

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
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    required
                    className="h-[48px] w-full border border-[#DCD5C9] bg-white px-4 text-[13px] text-[#0B162C] outline-none transition placeholder:text-[#A5ACB8] focus:border-[#9A742F] focus:ring-2 focus:ring-[#C59B43]/15"
                  />

                </div>

                {/* Password */}

                <div>

                  <label
                    htmlFor="password"
                    className="mb-2 block text-[12px] font-semibold text-[#0B162C]"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Create a password"
                      required
                      minLength={8}
                      className="h-[48px] w-full border border-[#DCD5C9] bg-white px-4 pr-12 text-[13px] text-[#0B162C] outline-none transition placeholder:text-[#A5ACB8] focus:border-[#9A742F] focus:ring-2 focus:ring-[#C59B43]/15"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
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

                  <p className="mt-2 text-[10px] text-[#8992A1]">
                    Use at least 8 characters.
                  </p>

                </div>

                {/* Confirm password */}

                <div>

                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-[12px] font-semibold text-[#0B162C]"
                  >
                    Confirm password
                  </label>

                  <div className="relative">

                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      required
                      minLength={8}
                      className="h-[48px] w-full border border-[#DCD5C9] bg-white px-4 pr-12 text-[13px] text-[#0B162C] outline-none transition placeholder:text-[#A5ACB8] focus:border-[#9A742F] focus:ring-2 focus:ring-[#C59B43]/15"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((previous) => !previous)
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                      className="absolute right-0 top-0 flex h-[48px] w-12 items-center justify-center text-[#8992A1] transition hover:text-[#0B162C]"
                    >
                      {showConfirmPassword ? (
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
                    role="status"
                    aria-live="polite"
                    className="border border-[#E5DED2] bg-[#F5F1E9] p-3 text-[11px] leading-5 text-[#596477]"
                  >
                    {formMessage}
                  </div>
                )}

                {/* Submit */}

                <button
                  type="submit"
                  className="group flex h-[50px] w-full items-center justify-center gap-3 bg-[#0B162C] px-5 text-[12px] font-bold text-white transition-all hover:bg-[#1A2D4C]"
                >
                  Create account

                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>

              </form>

              {/* Sign in */}

              <div className="mt-7 border-t border-[#E5DED2] pt-6 text-center">

                <p className="text-[12px] text-[#697386]">
                  Already have an account?{" "}

                  <Link
                    href="/login"
                    className="font-bold text-[#9A742F] transition hover:text-[#0B162C]"
                  >
                    Sign in
                  </Link>
                </p>

              </div>

              {/* Security note */}

              <div className="mt-7 flex items-center justify-center gap-2 text-[10px] text-[#8992A1]">
                <LockKeyhole size={13} />
                Your account details are handled securely.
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


"use client";

import { useState, type ElementType, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  CreditCard,
  FileCheck2,
  FileText,
  Fingerprint,
  Landmark,
  LockKeyhole,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

const profile = {
  profileId: "UF-BRW-2026-001",
  fullName: "K. Shanmukha Sri",
  dateOfBirth: "15 August 2005",
  email: "borrower@example.com",
  phone: "+91 XXXXX XXXXX",
  gender: "Not provided",
  aadhaar: "XXXX XXXX 4521",
  pan: "XXXXX1234X",
  address: "Address not provided",
  city: "Not provided",
  state: "Andhra Pradesh",
  pincode: "Not provided",
  businessName: "Sri Lakshmi Traders",
  businessType: "Retail / Trading",
  registrationNumber: "Not provided",
  businessAddress: "Business address not provided",
  monthlyRevenue: "Not provided",
  annualRevenue: "Not provided",
  monthlyExpenses: "Not provided",
  bankName: "Not provided",
  accountNumber: "XXXX XXXX XXXX",
  ifsc: "Not provided",
};

const navigation = [
  { label: "Overview", href: "/borrower", icon: Landmark },
  { label: "My Applications", href: "/borrower/applications", icon: FileText },
  { label: "My Loans", href: "/borrower/loans", icon: Wallet },
  { label: "Repayments", href: "/borrower/repayments", icon: CreditCard },
  { label: "Documents", href: "/borrower/documents", icon: FileCheck2 },
  { label: "Identity & Profile", href: "/borrower/identity", icon: UserRound },
];

function Sidebar({
  mobileOpen,
  setMobileOpen,
}: {
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
}) {
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[#0B162C]/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FCF9F4] transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[82px] items-center justify-between border-b border-[#E5DED2] px-7">
          <Link href="/borrower" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-[#E8D5A7]">
              <Landmark size={21} />
            </div>
            <div>
              <p className="text-[19px] font-bold tracking-tight text-[#0B162C]">
                UdyamFlow
              </p>
              <p className="text-[10px] uppercase tracking-[2px] text-[#8A806F]">
                Financial Trust
              </p>
            </div>
          </Link>

          <button
            onClick={() => setMobileOpen(false)}
            className="text-[#697386] lg:hidden"
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#9A9285]">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = item.href === "/borrower/identity";

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${
                    active
                      ? "bg-[#0B162C] text-[#F8E9C5]"
                      : "text-[#697386] hover:bg-[#F0EBE2] hover:text-[#0B162C]"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-[#E5DED2] bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck size={17} className="text-[#1B6B4A]" />
              <span className="text-xs font-semibold text-[#0B162C]">
                Your data is protected
              </span>
            </div>
            <p className="text-[11px] leading-5 text-[#858071]">
              Your personal information is handled securely and shared only
              for authorised financial verification.
            </p>
          </div>

          <div className="mt-5 flex items-center gap-3 border-t border-[#E5DED2] pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8D5A7] text-sm font-bold text-[#0B162C]">
              KS
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#0B162C]">
                {profile.fullName}
              </p>
              <p className="text-[10px] text-[#8A806F]">Borrower account</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#98752F]">
        <Icon size={19} strokeWidth={1.7} />
      </div>
      <div>
        <h2 className="text-[15px] font-semibold text-[#0B162C]">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-[#858071]">
          {description}
        </p>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: ElementType;
}) {
  return (
    <div className="border-b border-[#EEE9E0] py-4 last:border-0">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[1.3px] text-[#999184]">
        {label}
      </p>
      <div className="flex items-center gap-2">
        {Icon && <Icon size={15} className="shrink-0 text-[#A38A57]" />}
        <p className="break-words text-[13px] font-medium text-[#27334A]">
          {value}
        </p>
      </div>
    </div>
  );
}

function StatusItem({
  title,
  description,
  completed,
}: {
  title: string;
  description: string;
  completed: boolean;
}) {
  return (
    <div className="flex items-start gap-3 py-3">
      <div
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          completed
            ? "bg-[#E5F2E9] text-[#1B6B4A]"
            : "bg-[#F5EFE4] text-[#A38A57]"
        }`}
      >
        {completed ? <Check size={15} /> : <Clock3 size={15} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-[#27334A]">{title}</p>
        <p className="mt-1 text-[11px] leading-5 text-[#858071]">
          {description}
        </p>
      </div>
      <span
        className={`shrink-0 text-[10px] font-semibold ${
          completed ? "text-[#1B6B4A]" : "text-[#A38A57]"
        }`}
      >
        {completed ? "Complete" : "Pending"}
      </span>
    </div>
  );
}

function ProfileCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: ElementType;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#E5DED2] bg-white p-5 sm:p-6">
      <SectionHeading
        icon={Icon}
        title={title}
        description={subtitle}
      />
      {children}
    </section>
  );
}

export default function IdentityPage() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [showSensitive, setShowSensitive] = useState(false);

  const [showNotice, setShowNotice] = useState(true);

  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.profileId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FCF9F4] font-sans text-[#0B162C]">
      <Sidebar
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <main className="min-h-screen lg:pl-[260px]">
        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-[#0B162C] hover:bg-[#F0EBE2] lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-[10px] uppercase tracking-[1.8px] text-[#938A7D]">
                Borrower workspace
              </p>
              <p className="text-sm font-semibold text-[#0B162C]">
                Identity & Profile
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#E5DED2] bg-white px-3 py-2">
            <ShieldCheck size={15} className="text-[#1B6B4A]" />
            <span className="text-[11px] font-medium text-[#596477]">
              Secure profile
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-[1400px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-xs text-[#938A7D]">
            <Link
              href="/borrower"
              className="transition hover:text-[#0B162C]"
            >
              Dashboard
            </Link>
            <ChevronRight size={13} />
            <span className="font-medium text-[#0B162C]">
              Identity & Profile
            </span>
          </div>

          {/* Page title */}
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2.5px] text-[#A17C35]">
                Your identity, your trust
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] sm:text-[38px]">
                Identity & Profile
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[#747D8C]">
                Manage your personal identity, business information and
                financial profile in one secure place.
              </p>
            </div>

            <Link
              href="/borrower/documents"
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#0B162C] px-5 py-3 text-xs font-semibold text-[#F8E9C5] transition hover:bg-[#182B4B]"
            >
              Manage documents
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Demo notice */}
          {showNotice && (
            <div className="mb-7 flex items-start gap-3 rounded-xl border border-[#E9DDBF] bg-[#F8F0DE] px-4 py-3.5">
              <CircleAlert
                size={18}
                className="mt-0.5 shrink-0 text-[#9B762F]"
              />
              <div className="flex-1">
                <p className="text-xs font-semibold text-[#72551E]">
                  Illustrative profile information
                </p>
                <p className="mt-1 text-[11px] leading-5 text-[#8A7448]">
                  This page currently displays sample profile data for
                  frontend demonstration. Your actual information will be
                  loaded from the UdyamFlow backend after API integration.
                </p>
              </div>
              <button
                onClick={() => setShowNotice(false)}
                className="text-[#9B762F] hover:text-[#604719]"
                aria-label="Dismiss notice"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Profile hero */}
          <section className="relative mb-7 overflow-hidden rounded-2xl bg-[#0B162C] p-6 text-white sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-[#C59B43]/20" />
            <div className="pointer-events-none absolute -right-5 -top-12 h-52 w-52 rounded-full border border-[#C59B43]/20" />
            <div className="pointer-events-none absolute bottom-0 right-36 h-32 w-32 rounded-full bg-[#C59B43]/10 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div className="flex items-center gap-5">
                <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl border border-[#C59B43]/40 bg-[#C59B43]/15 text-2xl font-semibold text-[#E8D5A7]">
                  KS
                </div>

                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#C59B43]/40 bg-[#C59B43]/10 px-3 py-1 text-[9px] font-semibold uppercase tracking-[1.5px] text-[#E8D5A7]">
                      Borrower profile
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-[#B9C6D8]">
                      <LockKeyhole size={11} />
                      Private information
                    </span>
                  </div>

                  <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    {profile.fullName}
                  </h2>
                  <p className="mt-2 text-xs text-[#B9C6D8]">
                    {profile.businessName}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 md:items-end">
                <p className="text-[9px] uppercase tracking-[2px] text-[#AAB7C8]">
                  UdyamFlow profile ID
                </p>
                <button
                  onClick={handleCopyId}
                  className="flex w-fit items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#E8D5A7] transition hover:bg-white/10"
                >
                  {profile.profileId}
                  {copied ? (
                    <Check size={13} />
                  ) : (
                    <FileText size={13} />
                  )}
                </button>
                <p className="text-[10px] text-[#91A0B4]">
                  {copied ? "Copied to clipboard" : "Click to copy profile ID"}
                </p>
              </div>
            </div>

            <div className="relative mt-7 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
              <div>
                <p className="text-[10px] text-[#AAB7C8]">Account type</p>
                <p className="mt-1 text-sm font-medium text-white">
                  Individual borrower
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#AAB7C8]">Registered email</p>
                <p className="mt-1 break-all text-sm font-medium text-white">
                  {profile.email}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#AAB7C8]">Business</p>
                <p className="mt-1 text-sm font-medium text-white">
                  {profile.businessName}
                </p>
              </div>
            </div>
          </section>

          {/* Summary cards */}
          <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#E5DED2] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#98752F]">
                  <UserRound size={19} />
                </div>
                <span className="text-[10px] text-[#999184]">01</span>
              </div>
              <p className="text-xs text-[#858071]">Personal profile</p>
              <p className="mt-1 text-sm font-semibold text-[#0B162C]">
                Information saved
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DED2] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#98752F]">
                  <Fingerprint size={19} />
                </div>
                <span className="text-[10px] text-[#999184]">02</span>
              </div>
              <p className="text-xs text-[#858071]">Identity verification</p>
              <p className="mt-1 text-sm font-semibold text-[#0B162C]">
                Verification pending
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DED2] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#98752F]">
                  <Building2 size={19} />
                </div>
                <span className="text-[10px] text-[#999184]">03</span>
              </div>
              <p className="text-xs text-[#858071]">Business information</p>
              <p className="mt-1 text-sm font-semibold text-[#0B162C]">
                Profile available
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DED2] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#98752F]">
                  <ShieldCheck size={19} />
                </div>
                <span className="text-[10px] text-[#999184]">04</span>
              </div>
              <p className="text-xs text-[#858071]">Trust status</p>
              <p className="mt-1 text-sm font-semibold text-[#0B162C]">
                Awaiting verification
              </p>
            </div>
          </div>

          {/* Main profile content */}
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_350px]">
            <div className="space-y-6">
              {/* Personal details */}
              <ProfileCard
                icon={UserRound}
                title="Personal information"
                subtitle="Your basic identity and contact details."
              >
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Detail
                    label="Full name"
                    value={profile.fullName}
                    icon={UserRound}
                  />
                  <Detail
                    label="Date of birth"
                    value={profile.dateOfBirth}
                    icon={CalendarDays}
                  />
                  <Detail
                    label="Email address"
                    value={profile.email}
                    icon={Mail}
                  />
                  <Detail
                    label="Phone number"
                    value={profile.phone}
                    icon={Phone}
                  />
                  <Detail label="Gender" value={profile.gender} />
                  <Detail
                    label="Profile ID"
                    value={profile.profileId}
                  />
                </div>
              </ProfileCard>

              {/* Identity details */}
              <ProfileCard
                icon={Fingerprint}
                title="Identity information"
                subtitle="Government identity details associated with your account."
              >
                <div className="mb-4 flex items-center justify-between rounded-xl bg-[#F8F5EF] p-3">
                  <div className="flex items-center gap-2">
                    <LockKeyhole size={16} className="text-[#98752F]" />
                    <p className="text-[11px] font-medium text-[#596477]">
                      Sensitive information is masked
                    </p>
                  </div>
                  <button
                    onClick={() => setShowSensitive(!showSensitive)}
                    className="text-[11px] font-semibold text-[#98752F] hover:text-[#0B162C]"
                  >
                    {showSensitive ? "Hide details" : "Reveal details"}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Detail
                    label="Aadhaar number"
                    value={
                      showSensitive
                        ? profile.aadhaar
                        : "XXXX XXXX 4521"
                    }
                    icon={Fingerprint}
                  />
                  <Detail
                    label="PAN number"
                    value={
                      showSensitive
                        ? profile.pan
                        : "XXXXX1234X"
                    }
                    icon={CreditCard}
                  />
                </div>

                <p className="mt-4 rounded-lg border border-[#E9DDBF] bg-[#FBF7ED] p-3 text-[10px] leading-5 text-[#8A7448]">
                  For your security, never share your complete Aadhaar,
                  PAN or other identity details with unauthorised persons.
                  Actual identity verification will be handled securely
                  through the backend.
                </p>
              </ProfileCard>

              {/* Address details */}
              <ProfileCard
                icon={MapPin}
                title="Address information"
                subtitle="Your residential address and location details."
              >
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Detail
                    label="Residential address"
                    value={profile.address}
                    icon={MapPin}
                  />
                  <Detail label="City / Town" value={profile.city} />
                  <Detail label="State" value={profile.state} />
                  <Detail label="PIN code" value={profile.pincode} />
                </div>
              </ProfileCard>

              {/* Business details */}
              <ProfileCard
                icon={Building2}
                title="Business information"
                subtitle="Details about the business associated with your borrower account."
              >
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Detail
                    label="Business name"
                    value={profile.businessName}
                    icon={Building2}
                  />
                  <Detail
                    label="Business type"
                    value={profile.businessType}
                  />
                  <Detail
                    label="Registration number"
                    value={profile.registrationNumber}
                  />
                  <Detail
                    label="Business address"
                    value={profile.businessAddress}
                    icon={MapPin}
                  />
                </div>
              </ProfileCard>

              {/* Financial information */}
              <ProfileCard
                icon={Wallet}
                title="Financial information"
                subtitle="Financial information used to understand your business profile."
              >
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <Detail
                    label="Monthly revenue"
                    value={profile.monthlyRevenue}
                  />
                  <Detail
                    label="Annual revenue"
                    value={profile.annualRevenue}
                  />
                  <Detail
                    label="Monthly expenses"
                    value={profile.monthlyExpenses}
                  />
                  <Detail
                    label="Bank name"
                    value={profile.bankName}
                    icon={Landmark}
                  />
                  <Detail
                    label="Account number"
                    value={profile.accountNumber}
                    icon={CreditCard}
                  />
                  <Detail
                    label="IFSC code"
                    value={profile.ifsc}
                  />
                </div>
              </ProfileCard>
            </div>

            {/* Right side */}
            <div className="space-y-6">
              {/* Verification card */}
              <section className="rounded-2xl border border-[#E5DED2] bg-white p-5">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0B162C]">
                    Verification status
                  </h2>
                  <ShieldCheck size={19} className="text-[#98752F]" />
                </div>

                <div className="rounded-xl bg-[#F8F5EF] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1E6D0] text-[#98752F]">
                      <Clock3 size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0B162C]">
                        Verification pending
                      </p>
                      <p className="mt-1 text-[10px] text-[#858071]">
                        Sample demonstration status
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] leading-5 text-[#747D8C]">
                    Complete the required identity and document steps to
                    proceed with verification.
                  </p>
                </div>

                <div className="mt-5 divide-y divide-[#EEE9E0]">
                  <StatusItem
                    title="Personal information"
                    description="Basic profile information"
                    completed={true}
                  />
                  <StatusItem
                    title="Aadhaar verification"
                    description="Government identity verification"
                    completed={false}
                  />
                  <StatusItem
                    title="PAN verification"
                    description="Tax identity verification"
                    completed={false}
                  />
                  <StatusItem
                    title="Business verification"
                    description="Business registration details"
                    completed={false}
                  />
                  <StatusItem
                    title="Bank account verification"
                    description="Account ownership confirmation"
                    completed={false}
                  />
                </div>

                <Link
                  href="/borrower/documents"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-3 text-xs font-semibold text-[#F8E9C5] transition hover:bg-[#182B4B]"
                >
                  Complete verification
                  <ArrowRight size={15} />
                </Link>
              </section>

              {/* Documents card */}
              <section className="rounded-2xl border border-[#E5DED2] bg-white p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EBDD] text-[#98752F]">
                    <FileCheck2 size={19} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#0B162C]">
                      Document centre
                    </h2>
                    <p className="mt-1 text-[10px] text-[#858071]">
                      Manage your supporting documents
                    </p>
                  </div>
                </div>

                <p className="text-[11px] leading-5 text-[#858071]">
                  Upload identity, business and financial documents to
                  support your loan application.
                </p>

                <Link
                  href="/borrower/documents"
                  className="mt-5 flex items-center justify-between border-t border-[#EEE9E0] pt-4 text-xs font-semibold text-[#98752F] hover:text-[#0B162C]"
                >
                  Open document centre
                  <ArrowUpRight size={15} />
                </Link>
              </section>

              {/* Privacy card */}
              <section className="rounded-2xl border border-[#DDE8DF] bg-[#F2F7F1] p-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#E1EFE4] text-[#1B6B4A]">
                  <ShieldCheck size={20} />
                </div>
                <h2 className="text-sm font-semibold text-[#173D2B]">
                  Your information matters
                </h2>
                <p className="mt-2 text-[11px] leading-5 text-[#617969]">
                  UdyamFlow is designed to protect borrower information.
                  Sensitive identity and financial details should only be
                  accessible to authorised services.
                </p>
              </section>

              {/* Navigation links */}
              <section className="rounded-2xl border border-[#E5DED2] bg-white p-5">
                <h2 className="mb-3 text-sm font-semibold text-[#0B162C]">
                  Quick links
                </h2>

                <div className="space-y-1">
                  <Link
                    href="/borrower/applications"
                    className="flex items-center justify-between rounded-lg px-2 py-3 text-xs text-[#697386] transition hover:bg-[#F8F5EF] hover:text-[#0B162C]"
                  >
                    My applications
                    <ChevronRight size={15} />
                  </Link>
                  <Link
                    href="/borrower/loans"
                    className="flex items-center justify-between rounded-lg px-2 py-3 text-xs text-[#697386] transition hover:bg-[#F8F5EF] hover:text-[#0B162C]"
                  >
                    My loans
                    <ChevronRight size={15} />
                  </Link>
                  <Link
                    href="/borrower/passport"
                    className="flex items-center justify-between rounded-lg px-2 py-3 text-xs text-[#697386] transition hover:bg-[#F8F5EF] hover:text-[#0B162C]"
                  >
                    Trust passport
                    <ChevronRight size={15} />
                  </Link>
                </div>
              </section>
            </div>
          </div>

          {/* Footer */}
          <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[10px] text-[#999184] sm:flex-row">
            <p>© 2026 UdyamFlow. Financial trust for every entrepreneur.</p>
            <div className="flex items-center gap-2">
              <LockKeyhole size={12} />
              <span>Secure borrower workspace</span>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}

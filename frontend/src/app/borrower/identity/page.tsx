
"use client";

import { useRef, useState, type ChangeEvent } from "react";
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
  UserRound,
  Building2,
  Fingerprint,
  FileCheck2,
  Upload,
  CheckCircle2,
  Clock3,
  AlertCircle,
  LockKeyhole,
  Info,
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  FileImage,
  Trash2,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", href: "/borrower", icon: LayoutDashboard },
  { label: "My Applications", href: "/borrower/applications/new", icon: FileText },
  { label: "My Loans", href: "/borrower/loans", icon: Wallet },
  { label: "Repayments", href: "/borrower/repayments", icon: CreditCard },
  { label: "Documents", href: "/borrower/documents", icon: FolderOpen },
  { label: "Trust Passport", href: "/borrower/passport", icon: ShieldCheck },
];

type UploadItem = {
  name: string;
  size: string;
};

export default function IdentityPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [personalFile, setPersonalFile] = useState<UploadItem | null>(null);
  const [businessFile, setBusinessFile] = useState<UploadItem | null>(null);
  const [message, setMessage] = useState("");

  const personalInputRef = useRef<HTMLInputElement>(null);
  const businessInputRef = useRef<HTMLInputElement>(null);

  function handleFile(
    event: ChangeEvent<HTMLInputElement>,
    type: "personal" | "business"
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Please select a PDF, JPG, PNG or WEBP file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("File size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    const item = {
      name: file.name,
      size:
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
    };

    if (type === "personal") setPersonalFile(item);
    else setBusinessFile(item);

    setMessage("File selected in this demo. It has not been submitted for verification.");
    event.target.value = "";
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#17243B]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FFFEFC] transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
          <div className="flex h-[86px] items-center gap-3 border-b border-[#EDE7DD] px-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-[#D7B66E]">
              <ShieldCheck size={23} />
            </div>
            <div>
              <h1 className="text-[19px] font-bold tracking-tight text-[#0B162C]">UdyamFlow</h1>
              <p className="text-[10px] tracking-[2px] text-[#9A896A]">FINANCIAL TRUST</p>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="ml-auto p-2 lg:hidden" aria-label="Close menu">
              <X size={19} />
            </button>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A29A8C]">Workspace</p>
            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.label} href={item.href} onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] text-[#737C8B] transition hover:bg-[#F8F5EF]">
                    <Icon size={18} className="text-[#9299A5]" />
                    {item.label}
                  </Link>
                );
              })}
              <div className="flex items-center gap-3 rounded-xl border border-[#E9DFC9] bg-[#F5EFE3] px-3.5 py-3 text-[13px] font-semibold text-[#17243B]">
                <Fingerprint size={18} className="text-[#B28A3E]" />
                Identity Verification
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
              </div>
            </nav>
          </div>

          <div className="mt-auto p-5">
            <div className="rounded-2xl border border-[#E9E0D2] bg-[#F8F4EC] p-4">
              <LockKeyhole size={20} className="text-[#9B783A]" />
              <p className="mt-3 text-sm font-semibold text-[#17243B]">Identity protection</p>
              <p className="mt-1 text-xs leading-5 text-[#7C8490]">Share identity information only through authorised and secure verification processes.</p>
            </div>
            <Link href="/borrower/settings" className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#737C8B] hover:bg-[#F8F5EF]">
              <Settings size={18} /> Settings
            </Link>
            <div className="mt-3 flex items-center gap-3 border-t border-[#EDE7DD] pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DFD0] text-sm font-bold text-[#735B35]">KS</div>
              <div>
                <p className="text-sm font-semibold text-[#17243B]">Borrower Account</p>
                <p className="text-xs text-[#9299A5]">Business owner</p>
              </div>
              <ChevronDown size={16} className="ml-auto text-[#9299A5]" />
            </div>
          </div>
        </aside>

        {/* Main */}
        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md md:px-9">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenuOpen(true)} className="rounded-lg p-2 lg:hidden" aria-label="Open menu">
                <Menu size={21} />
              </button>
              <div>
                <p className="text-xs text-[#9299A5]">Borrower workspace / Identity</p>
                <h2 className="mt-0.5 text-lg font-semibold text-[#17243B]">Identity Verification</h2>
              </div>
            </div>
            <div className="flex items-center gap-3 md:gap-5">
              <button className="relative rounded-full border border-[#E5DED2] bg-white p-2.5 text-[#697386]" aria-label="Notifications">
                <Bell size={17} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8DFD0] text-xs font-bold text-[#735B35]">KS</div>
                <span className="text-sm font-medium text-[#39445A]">My Account</span>
                <ChevronDown size={15} className="text-[#9299A5]" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
            {/* Heading */}
            <div>
              <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">
                <span className="h-px w-7 bg-[#C59B43]" /> Know your borrower
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">
                Identity <span className="text-[#C59B43]">Verification</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#7B8492]">
                Manage your personal and business identity records for a more transparent lending experience.
              </p>
            </div>

            {/* Demo notice */}
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
              <Info size={18} className="mt-0.5 shrink-0 text-[#A47C35]" />
              <p className="text-xs leading-5 text-[#776747]">
                <strong className="text-[#6E542B]">Demo environment.</strong> This page demonstrates the identity workflow only. Selecting a file does not verify your identity or transmit personal information to the backend. Do not upload real Aadhaar or PAN details into this demo.
              </p>
            </div>

            {/* Status banner */}
            <div className="relative mt-7 overflow-hidden rounded-3xl bg-[#0B162C] p-7 text-white md:p-9">
              <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-[#C59B43]/20" />
              <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#D7B66E]">
                    <Fingerprint size={16} /> Identity status
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold md:text-3xl">Complete your identity profile</h2>
                  <p className="mt-3 text-sm leading-6 text-[#C2C9D4]">
                    Add the necessary identity information and supporting documents. Your verification status will be updated when the backend verification process is connected.
                  </p>
                </div>
                <div className="min-w-[210px] rounded-2xl border border-white/15 bg-white/[0.07] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#B7C0CD]">Current status</span>
                    <Clock3 size={18} className="text-[#D7B66E]" />
                  </div>
                  <p className="mt-4 text-xl font-semibold text-[#E8D5A7]">Not submitted</p>
                  <p className="mt-2 text-xs text-[#B7C0CD]">Awaiting backend verification</p>
                </div>
              </div>
            </div>

            {/* Identity cards */}
            <div className="mt-7 grid gap-5 xl:grid-cols-2">
              {/* Personal identity */}
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><UserRound size={21} /></div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#17243B]">Personal identity</h3>
                      <p className="mt-1 text-xs text-[#9299A5]">Individual identity information</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1 text-[10px] font-semibold text-[#92713A]">Not submitted</span>
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-[#586275]">Full name</label>
                    <input disabled placeholder="Retrieved from verified identity" className="mt-2 w-full rounded-xl border border-[#E5DED2] bg-[#FAF8F4] px-4 py-3 text-sm text-[#7B8492] outline-none placeholder:text-[#A0A6B0]" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#586275]">Date of birth</label>
                    <input disabled placeholder="Available after backend integration" className="mt-2 w-full rounded-xl border border-[#E5DED2] bg-[#FAF8F4] px-4 py-3 text-sm text-[#7B8492] outline-none placeholder:text-[#A0A6B0]" />
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-[#EEE9E1] bg-[#FAF8F4] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <FileCheck2 size={17} className="text-[#A1844D]" />
                      <span className="text-sm font-semibold text-[#344057]">Identity proof</span>
                    </div>
                    <span className="text-[10px] text-[#9299A5]">Demo upload</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#9299A5]">In a live system, accepted identity proof types and verification rules are defined by the backend and applicable requirements.</p>

                  {personalFile ? (
                    <div className="mt-4 flex items-center gap-3 rounded-lg border border-[#D8E9DD] bg-[#EFF6F0] p-3">
                      <FileImage size={18} className="text-[#39815B]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#344057]">{personalFile.name}</p>
                        <p className="mt-1 text-[10px] text-[#9299A5]">{personalFile.size} · Selected locally</p>
                      </div>
                      <button onClick={() => setPersonalFile(null)} className="rounded-lg p-2 text-[#9299A5] hover:bg-white" aria-label="Remove selected file"><Trash2 size={15} /></button>
                    </div>
                  ) : (
                    <button onClick={() => personalInputRef.current?.click()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#CFC3AE] bg-white px-4 py-4 text-xs font-semibold text-[#8B744B] hover:border-[#B18B47] hover:bg-[#F8F3E9]">
                      <Upload size={16} /> Select identity document
                    </button>
                  )}
                  <input ref={personalInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => handleFile(e, "personal")} className="hidden" />
                </div>
              </div>

              {/* Business identity */}
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]"><Building2 size={21} /></div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#17243B]">Business identity</h3>
                      <p className="mt-1 text-xs text-[#9299A5]">Business ownership information</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1 text-[10px] font-semibold text-[#92713A]">Not submitted</span>
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-[#586275]">Business name</label>
                    <input disabled placeholder="Retrieved from business profile" className="mt-2 w-full rounded-xl border border-[#E5DED2] bg-[#FAF8F4] px-4 py-3 text-sm text-[#7B8492] outline-none placeholder:text-[#A0A6B0]" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#586275]">Business registration type</label>
                    <input disabled placeholder="Available after backend integration" className="mt-2 w-full rounded-xl border border-[#E5DED2] bg-[#FAF8F4] px-4 py-3 text-sm text-[#7B8492] outline-none placeholder:text-[#A0A6B0]" />
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-[#EEE9E1] bg-[#FAF8F4] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <FileCheck2 size={17} className="text-[#A1844D]" />
                      <span className="text-sm font-semibold text-[#344057]">Business proof</span>
                    </div>
                    <span className="text-[10px] text-[#9299A5]">Demo upload</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#9299A5]">Attach a relevant business registration document when the real submission workflow is available.</p>

                  {businessFile ? (
                    <div className="mt-4 flex items-center gap-3 rounded-lg border border-[#D8E9DD] bg-[#EFF6F0] p-3">
                      <FileImage size={18} className="text-[#39815B]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#344057]">{businessFile.name}</p>
                        <p className="mt-1 text-[10px] text-[#9299A5]">{businessFile.size} · Selected locally</p>
                      </div>
                      <button onClick={() => setBusinessFile(null)} className="rounded-lg p-2 text-[#9299A5] hover:bg-white" aria-label="Remove selected file"><Trash2 size={15} /></button>
                    </div>
                  ) : (
                    <button onClick={() => businessInputRef.current?.click()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#CFC3AE] bg-white px-4 py-4 text-xs font-semibold text-[#8B744B] hover:border-[#B18B47] hover:bg-[#F8F3E9]">
                      <Upload size={16} /> Select business document
                    </button>
                  )}
                  <input ref={businessInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => handleFile(e, "business")} className="hidden" />
                </div>
              </div>
            </div>

            {message && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3 text-xs leading-5 text-[#80683C]">
                <Info size={15} className="mt-0.5 shrink-0" />
                <span>{message}</span>
                <button onClick={() => setMessage("")} className="ml-auto" aria-label="Dismiss message"><X size={15} /></button>
              </div>
            )}

            {/* Verification steps */}
            <div className="mt-8 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
              <h3 className="text-lg font-semibold text-[#17243B]">Verification journey</h3>
              <p className="mt-1 text-xs text-[#9299A5]">How identity verification is expected to work</p>

              <div className="mt-7 grid gap-6 md:grid-cols-4">
                {[
                  { number: "01", title: "Provide details", detail: "Submit the required identity information.", icon: UserRound },
                  { number: "02", title: "Upload documents", detail: "Provide the required supporting records.", icon: Upload },
                  { number: "03", title: "Verification", detail: "Backend checks the submitted information.", icon: ShieldCheck },
                  { number: "04", title: "Confirmation", detail: "Receive the verification result.", icon: CheckCircle2 },
                ].map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.number} className="relative">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]"><Icon size={19} /></div>
                      <p className="mt-4 text-[10px] font-semibold tracking-[1.5px] text-[#B28A3E]">STEP {step.number}</p>
                      <h4 className="mt-2 text-sm font-semibold text-[#344057]">{step.title}</h4>
                      <p className="mt-1 text-xs leading-5 text-[#9299A5]">{step.detail}</p>
                      {index !== 3 && <ArrowRight size={16} className="absolute right-0 top-4 hidden text-[#D0C3AC] md:block" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Privacy */}
            <div className="mt-7 flex flex-col justify-between gap-5 rounded-2xl border border-[#E8E0D5] bg-[#F7F2E9] p-6 md:flex-row md:items-center md:p-7">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-[#E9DFC9] p-3 text-[#9B783A]"><LockKeyhole size={21} /></div>
                <div>
                  <h3 className="text-base font-semibold text-[#17243B]">Your identity. Your control.</h3>
                  <p className="mt-1 max-w-xl text-xs leading-5 text-[#7D776C]">
                    A production identity workflow should use secure backend verification, access controls and appropriate consent before sharing personal data.
                  </p>
                </div>
              </div>
              <Link href="/borrower/documents" className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#92713A] hover:text-[#735B35]">
                Go to documents <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/borrower/passport" className="flex items-center gap-2 rounded-xl border border-[#E5DED2] bg-white px-5 py-3 text-xs font-semibold text-[#586275] hover:border-[#C59B43]">
                View Trust Passport <ArrowRight size={15} />
              </Link>
              <Link href="/borrower" className="flex items-center gap-2 rounded-xl bg-[#0B162C] px-5 py-3 text-xs font-semibold text-white hover:bg-[#172B4B]">
                Back to dashboard <ArrowUpRight size={15} />
              </Link>
            </div>

            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[11px] text-[#9AA0A9] sm:flex-row">
              <p>© 2026 UdyamFlow. Built on trust and transparency.</p>
              <span className="flex items-center gap-1.5"><ShieldCheck size={13} /> Identity workspace</span>
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

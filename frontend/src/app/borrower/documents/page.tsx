
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LayoutDashboard,
  FileText,
  Wallet,
  CreditCard,
  FolderOpen,
  Settings,
  Bell,
  ChevronDown,
  Menu,
  X,
  Upload,
  File,
  FileCheck2,
  FileImage,
  Trash2,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowUpRight,
  LockKeyhole,
  Plus,
  Info,
} from "lucide-react";

type DocumentItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  required: boolean;
  multiple?: boolean;
};

const documentItems: DocumentItem[] = [
  {
    id: "aadhaar",
    title: "Aadhaar Card",
    description: "Upload your Aadhaar card. Mask the Aadhaar number where possible.",
    category: "Identity Verification",
    required: true,
  },
  {
    id: "pan",
    title: "PAN Card",
    description: "Upload a clear copy of your PAN card.",
    category: "Identity Verification",
    required: true,
  },
  {
    id: "business-registration",
    title: "Business Registration Certificate",
    description: "Udyam registration, GST certificate or other applicable registration.",
    category: "Business Documents",
    required: true,
  },
  {
    id: "gst",
    title: "GST Certificate",
    description: "Upload your GST registration certificate, if applicable.",
    category: "Business Documents",
    required: false,
  },
  {
    id: "bank-statement",
    title: "Bank Statements",
    description: "Upload recent bank statements requested by your lender.",
    category: "Financial Documents",
    required: true,
    multiple: true,
  },
  {
    id: "income-proof",
    title: "Income Proof",
    description: "Upload income statements, ITR or other requested financial proof.",
    category: "Financial Documents",
    required: true,
    multiple: true,
  },
  {
    id: "address-proof",
    title: "Address Proof",
    description: "Upload an accepted proof of residential or business address.",
    category: "Additional Documents",
    required: true,
  },
  {
    id: "business-proof",
    title: "Business Ownership Proof",
    description: "Upload partnership deed, shop licence or applicable ownership proof.",
    category: "Additional Documents",
    required: false,
    multiple: true,
  },
  {
    id: "other",
    title: "Other Supporting Documents",
    description: "Upload any additional documents requested by your lender.",
    category: "Additional Documents",
    required: false,
    multiple: true,
  },
];

const categories = [
  "Identity Verification",
  "Business Documents",
  "Financial Documents",
  "Additional Documents",
];

type UploadedFile = {
  id: string;
  file: File;
};

function formatSize(size: number) {
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(0)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentsPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, UploadedFile[]>>({});
  const [error, setError] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const totalSelected = Object.values(uploadedFiles).reduce(
    (total, files) => total + files.length,
    0
  );

  const requiredDocuments = documentItems.filter((item) => item.required);

  const completedRequired = requiredDocuments.filter(
    (item) => (uploadedFiles[item.id]?.length ?? 0) > 0
  ).length;

  const completion = Math.round(
    (completedRequired / requiredDocuments.length) * 100
  );

  function handleFileChange(
    documentId: string,
    files: FileList | null,
    multiple = false
  ) {
    if (!files || files.length === 0) return;

    setError((previous) => ({ ...previous, [documentId]: "" }));
    setNotice("");

    const selectedFiles = Array.from(files);

    const invalidFile = selectedFiles.find((file) => {
      const validType = [
        "application/pdf",
        "image/jpeg",
        "image/png",
      ].includes(file.type);

      const validSize = file.size <= 5 * 1024 * 1024;

      return !validType || !validSize;
    });

    if (invalidFile) {
      setError((previous) => ({
        ...previous,
        [documentId]: "Use PDF, JPG or PNG files up to 5 MB each.",
      }));
      return;
    }

    setUploadedFiles((previous) => {
      const existing = previous[documentId] ?? [];
      const additions = selectedFiles.map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        file,
      }));

      const combined = multiple
        ? [...existing, ...additions]
        : additions.slice(0, 1);

      const unique = combined.filter(
        (item, index, array) =>
          array.findIndex((other) => other.id === item.id) === index
      );

      return {
        ...previous,
        [documentId]: unique,
      };
    });
  }

  function removeFile(documentId: string, fileId: string) {
    setUploadedFiles((previous) => ({
      ...previous,
      [documentId]: (previous[documentId] ?? []).filter(
        (item) => item.id !== fileId
      ),
    }));
  }

  function handleSubmit() {
    if (completedRequired < requiredDocuments.length) {
      setNotice(
        "Please select all required documents before submitting your document checklist."
      );
      return;
    }

    setNotice(
      "All required documents have been selected. Connect the document upload API to securely submit them for verification."
    );
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#17243B]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FFFEFC] transition-transform lg:static lg:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-[86px] items-center gap-3 border-b border-[#EDE7DD] px-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B162C] text-[#D7B66E]">
              <ShieldCheck size={23} />
            </div>
            <div>
              <h1 className="text-[19px] font-bold text-[#0B162C]">
                UdyamFlow
              </h1>
              <p className="text-[10px] tracking-[2px] text-[#9A896A]">
                FINANCIAL TRUST
              </p>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="ml-auto lg:hidden"
              aria-label="Close menu"
            >
              <X size={19} />
            </button>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A29A8C]">
              Workspace
            </p>

            <nav className="space-y-1">
              {[
                { label: "Dashboard", href: "/borrower", icon: LayoutDashboard },
                { label: "My Applications", href: "/borrower/applications", icon: FileText },
                { label: "My Loans", href: "/borrower/loans", icon: Wallet },
                { label: "Repayments", href: "/borrower/repayments", icon: CreditCard },
                { label: "Documents", href: "/borrower/documents", icon: FolderOpen, active: true },
                { label: "Trust Passport", href: "/borrower/passport", icon: ShieldCheck },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] transition ${
                      item.active
                        ? "border border-[#E9DFC9] bg-[#F5EFE3] font-semibold text-[#17243B]"
                        : "text-[#737C8B] hover:bg-[#F8F5EF]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={item.active ? "text-[#B28A3E]" : "text-[#9299A5]"}
                    />
                    {item.label}
                    {item.active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto p-5">
            <div className="rounded-2xl border border-[#E9E0D2] bg-[#F8F4EC] p-4">
              <LockKeyhole size={21} className="text-[#9B783A]" />
              <p className="mt-3 text-sm font-semibold">Secure document vault</p>
              <p className="mt-1 text-xs leading-5 text-[#7C8490]">
                Keep your required business and identity documents organised.
              </p>
            </div>

            <Link
              href="/borrower/settings"
              className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#737C8B] hover:bg-[#F8F5EF]"
            >
              <Settings size={18} />
              Settings
            </Link>

            <div className="mt-3 flex items-center gap-3 border-t border-[#EDE7DD] pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DFD0] text-sm font-bold text-[#735B35]">
                KS
              </div>
              <div>
                <p className="text-sm font-semibold">Borrower Account</p>
                <p className="text-xs text-[#9299A5]">Business owner</p>
              </div>
              <ChevronDown size={16} className="ml-auto text-[#9299A5]" />
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md md:px-9">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={21} />
              </button>
              <div>
                <p className="text-xs text-[#9299A5]">
                  Borrower workspace / Documents
                </p>
                <h2 className="mt-0.5 text-lg font-semibold">
                  Document Centre
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                className="relative rounded-full border border-[#E5DED2] bg-white p-2.5 text-[#697386]"
                aria-label="Notifications"
              >
                <Bell size={17} />
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8DFD0] text-xs font-bold text-[#735B35]">
                  KS
                </div>
                <span className="text-sm font-medium">My Account</span>
                <ChevronDown size={15} className="text-[#9299A5]" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1250px] px-5 py-8 md:px-9 md:py-10">

            {/* PAGE TITLE */}
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">
                  <span className="h-px w-7 bg-[#C59B43]" />
                  Document management
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">
                  Your Document <span className="text-[#C59B43]">Vault</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#7B8492]">
                  Upload your identity, business and financial documents
                  individually to complete your loan application.
                </p>
              </div>

              <span className="w-fit rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-2 text-[10px] font-semibold text-[#92713A]">
                {totalSelected} FILES SELECTED
              </span>
            </div>

            {/* SECURITY NOTICE */}
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
              <LockKeyhole size={18} className="mt-0.5 shrink-0 text-[#A47C35]" />
              <div>
                <p className="text-xs font-semibold text-[#6E542B]">
                  Protect your personal information
                </p>
                <p className="mt-1 text-xs leading-5 text-[#80683C]">
                  Upload only documents requested for your application. Avoid
                  sharing unnecessary personal information. Use masked Aadhaar
                  wherever accepted by the lender.
                </p>
              </div>
            </div>

            {/* PROGRESS */}
            <section className="mt-7 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-medium text-[#818A98]">
                    Required document checklist
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-[#17243B]">
                    {completedRequired} of {requiredDocuments.length} completed
                  </h2>
                  <p className="mt-1 text-xs text-[#9299A5]">
                    Select the required documents below to complete your checklist.
                  </p>
                </div>
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-[5px] border-[#EAE5DB] text-xl font-bold text-[#9B783A]">
                  {completion}%
                </div>
              </div>

              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-[#EAE5DB]">
                <div
                  className="h-full rounded-full bg-[#C59B43] transition-all duration-500"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <div className="mt-3 flex justify-between text-[10px] text-[#9299A5]">
                <span>Not started</span>
                <span>Checklist selected</span>
              </div>
            </section>

            {/* DOCUMENT CATEGORIES */}
            {categories.map((category) => {
              const categoryDocuments = documentItems.filter(
                (item) => item.category === category
              );

              return (
                <section key={category} className="mt-9">
                  <div className="mb-5">
                    <h2 className="text-lg font-semibold text-[#17243B]">
                      {category}
                    </h2>
                    <p className="mt-1 text-xs text-[#9299A5]">
                      Upload the documents listed in this section.
                    </p>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    {categoryDocuments.map((document) => {
                      const files = uploadedFiles[document.id] ?? [];
                      const hasFiles = files.length > 0;

                      return (
                        <div
                          key={document.id}
                          className="rounded-2xl border border-[#E8E0D5] bg-white p-5 transition hover:border-[#D6C7A9]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]">
                                <FileText size={20} />
                              </div>
                              <div>
                                <h3 className="text-sm font-semibold text-[#344057]">
                                  {document.title}
                                </h3>
                                <p className="mt-1 text-xs leading-5 text-[#9299A5]">
                                  {document.description}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold ${
                                document.required
                                  ? "bg-[#F8EEEE] text-[#A64F4F]"
                                  : "bg-[#F3EFE8] text-[#8B795A]"
                              }`}
                            >
                              {document.required ? "REQUIRED" : "OPTIONAL"}
                            </span>
                          </div>

                          {/* FILE INPUT */}
                          <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D9CFBF] bg-[#FCFAF6] px-4 py-6 text-center transition hover:border-[#C59B43] hover:bg-[#F9F5ED]">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1E8D8] text-[#9B783A]">
                              <Upload size={19} />
                            </div>
                            <p className="mt-3 text-xs font-semibold text-[#344057]">
                              Click to upload {document.multiple ? "files" : "a file"}
                            </p>
                            <p className="mt-1 text-[10px] text-[#9299A5]">
                              PDF, JPG or PNG · Maximum 5 MB per file
                            </p>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                              multiple={document.multiple ?? false}
                              className="hidden"
                              onChange={(event) => {
                                handleFileChange(
                                  document.id,
                                  event.target.files,
                                  document.multiple
                                );
                                event.target.value = "";
                              }}
                            />
                          </label>

                          {/* SELECTED FILES */}
                          {hasFiles && (
                            <div className="mt-4 space-y-2">
                              {files.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-center gap-3 rounded-xl border border-[#DCE9DF] bg-[#F2F8F3] p-3"
                                >
                                  <div className="rounded-lg bg-white p-2 text-[#39815B]">
                                    {item.file.type === "application/pdf" ? (
                                      <FileText size={17} />
                                    ) : (
                                      <FileImage size={17} />
                                    )}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-[#344057]">
                                      {item.file.name}
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#9299A5]">
                                      {formatSize(item.file.size)} · Selected locally
                                    </p>
                                  </div>

                                  <CheckCircle2
                                    size={17}
                                    className="shrink-0 text-[#39815B]"
                                  />

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeFile(document.id, item.id)
                                    }
                                    className="rounded-lg p-2 text-[#A66A5D] hover:bg-white"
                                    aria-label={`Remove ${item.file.name}`}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {error[document.id] && (
                            <p className="mt-3 flex items-center gap-2 text-xs text-[#AE5949]">
                              <AlertCircle size={14} />
                              {error[document.id]}
                            </p>
                          )}

                          <div className="mt-4 flex items-center justify-between border-t border-[#F0ECE5] pt-3">
                            <span className="text-[10px] text-[#9299A5]">
                              {hasFiles
                                ? `${files.length} file(s) selected`
                                : "No file selected"}
                            </span>

                            <span
                              className={`flex items-center gap-1 text-[10px] font-semibold ${
                                hasFiles
                                  ? "text-[#39815B]"
                                  : "text-[#9299A5]"
                              }`}
                            >
                              {hasFiles ? (
                                <>
                                  <CheckCircle2 size={13} /> Selected
                                </>
                              ) : (
                                <>
                                  <Clock3 size={13} /> Pending
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* SUBMISSION */}
            <section className="mt-9 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#9B783A]">
                  <FileCheck2 size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#17243B]">
                    Document checklist summary
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#9299A5]">
                    Review your selected documents before connecting them to
                    your loan application.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-[#FAF8F4] p-4">
                  <p className="text-xs text-[#9299A5]">Required categories</p>
                  <p className="mt-2 text-2xl font-semibold">
                    {requiredDocuments.length}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF8F4] p-4">
                  <p className="text-xs text-[#9299A5]">Completed checklist items</p>
                  <p className="mt-2 text-2xl font-semibold text-[#39815B]">
                    {completedRequired}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF8F4] p-4">
                  <p className="text-xs text-[#9299A5]">Selected files</p>
                  <p className="mt-2 text-2xl font-semibold text-[#9B783A]">
                    {totalSelected}
                  </p>
                </div>
              </div>

              {notice && (
                <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] p-4 text-xs leading-5 text-[#80683C]">
                  <Info size={16} className="mt-0.5 shrink-0" />
                  {notice}
                </div>
              )}

              <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#EEE9E1] pt-5 sm:flex-row sm:items-center">
                <p className="max-w-md text-[11px] leading-5 text-[#9299A5]">
                  Selecting files here does not submit them to the server.
                  Secure backend upload and document verification are required
                  before they become part of your application.
                </p>

                <button
                  onClick={handleSubmit}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#172B4B]"
                >
                  Review documents <ArrowUpRight size={16} />
                </button>
              </div>
            </section>

            <footer className="mt-10 border-t border-[#E5DED2] py-6 text-[11px] text-[#9AA0A9]">
              © 2026 UdyamFlow. Built on trust and transparency.
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

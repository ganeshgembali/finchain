
"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  FileText,
  Wallet,
  CreditCard,
  ShieldCheck,
  UserRound,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  Upload,
  Download,
  Eye,
  FileCheck2,
  FileClock,
  FileWarning,
  FolderOpen,
  Plus,
  X,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Building2,
  BriefcaseBusiness,
  Receipt,
  Landmark,
  ArrowUpRight,
  Menu,
} from "lucide-react";

type DocumentStatus = "Verified" | "Pending review" | "Action required";
type Category = "Identity" | "Business" | "Financial" | "Loan related";

type DocumentItem = {
  id: number;
  name: string;
  description: string;
  category: Category;
  status: DocumentStatus;
  date: string;
  size: string;
  required: boolean;
  file?: File;
};

const initialDocuments: DocumentItem[] = [
  {
    id: 1,
    name: "Aadhaar Card",
    description: "Identity proof",
    category: "Identity",
    status: "Verified",
    date: "10 Dec 2026",
    size: "1.8 MB",
    required: true,
  },
  {
    id: 2,
    name: "PAN Card",
    description: "Tax identification",
    category: "Identity",
    status: "Verified",
    date: "10 Dec 2026",
    size: "840 KB",
    required: true,
  },
  {
    id: 3,
    name: "Business Registration",
    description: "Business ownership proof",
    category: "Business",
    status: "Pending review",
    date: "12 Dec 2026",
    size: "2.4 MB",
    required: true,
  },
  {
    id: 4,
    name: "Bank Statement",
    description: "Recent 6-month statement",
    category: "Financial",
    status: "Verified",
    date: "12 Dec 2026",
    size: "3.1 MB",
    required: true,
  },
  {
    id: 5,
    name: "Income Statement",
    description: "Business income details",
    category: "Financial",
    status: "Action required",
    date: "13 Dec 2026",
    size: "1.2 MB",
    required: true,
  },
  {
    id: 6,
    name: "Loan Agreement",
    description: "Loan application document",
    category: "Loan related",
    status: "Pending review",
    date: "14 Dec 2026",
    size: "960 KB",
    required: false,
  },
];

const categories: Category[] = [
  "Identity",
  "Business",
  "Financial",
  "Loan related",
];

const categoryIcons = {
  Identity: UserRound,
  Business: Building2,
  Financial: Receipt,
  "Loan related": Landmark,
};

const statusStyles: Record<DocumentStatus, string> = {
  Verified: "bg-[#E8F3EC] text-[#26734E] border-[#D2E8DA]",
  "Pending review": "bg-[#FFF5E4] text-[#9A6B1D] border-[#F0E1BF]",
  "Action required": "bg-[#FCECE8] text-[#AE5949] border-[#F0D6CF]",
};

function StatusBadge({ status }: { status: DocumentStatus }) {
  const Icon =
    status === "Verified"
      ? CheckCircle2
      : status === "Pending review"
        ? Clock3
        : AlertCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

export default function DocumentsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [documents, setDocuments] =
    useState<DocumentItem[]>(initialDocuments);
  const [activeCategory, setActiveCategory] = useState("All documents");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDocument, setSelectedDocument] =
    useState<DocumentItem | null>(null);
  const [uploadCategory, setUploadCategory] =
    useState<Category>("Business");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const verifiedCount = documents.filter(
    (doc) => doc.status === "Verified"
  ).length;

  const pendingCount = documents.filter(
    (doc) => doc.status === "Pending review"
  ).length;

  const actionCount = documents.filter(
    (doc) => doc.status === "Action required"
  ).length;

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesCategory =
        activeCategory === "All documents" ||
        doc.category === activeCategory;

      const matchesSearch =
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.description.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [documents, activeCategory, searchQuery]);

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadMessage("Please select a PDF, JPG, PNG or WEBP file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadMessage("File size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    const newDocument: DocumentItem = {
      id: Date.now(),
      name: file.name,
      description: "Newly uploaded document",
      category: uploadCategory,
      status: "Pending review",
      date: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      size:
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
      required: false,
      file,
    };

    setDocuments((previous) => [newDocument, ...previous]);
    setUploadMessage(`${file.name} added to your demo document list.`);
    event.target.value = "";
  }

  function downloadDocument(doc: DocumentItem) {
    if (!doc.file) {
      setUploadMessage(
        "This is sample data. The original document is not available to download."
      );
      return;
    }

    const url = URL.createObjectURL(doc.file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = doc.file.name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function openUpload(category?: Category) {
    if (category) setUploadCategory(category);
    fileInputRef.current?.click();
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#17243B]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-[#E5DED2] bg-[#FFFEFC] transition-transform duration-300 lg:static lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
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
              onClick={() => setMobileMenuOpen(false)}
              className="ml-auto rounded-lg p-2 text-[#697386] lg:hidden"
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
                {
                  label: "Dashboard",
                  icon: LayoutDashboard,
                  href: "/borrower",
                },
                {
                  label: "My Applications",
                  icon: FileText,
                  href: "/borrower/applications/new",
                },
                {
                  label: "My Loans",
                  icon: Wallet,
                  href: "/borrower/loans",
                },
                {
                  label: "Repayments",
                  icon: CreditCard,
                  href: "/borrower/repayments",
                },
                {
                  label: "Documents",
                  icon: FolderOpen,
                  href: "/borrower/documents",
                  active: true,
                },
                {
                  label: "Trust Passport",
                  icon: ShieldCheck,
                  href: "/borrower/passport",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] transition ${
                      item.active
                        ? "border border-[#E9DFC9] bg-[#F5EFE3] font-semibold text-[#17243B]"
                        : "text-[#737C8B] hover:bg-[#F8F5EF] hover:text-[#17243B]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={
                        item.active ? "text-[#B28A3E]" : "text-[#9299A5]"
                      }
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
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE3D0] text-[#9B783A]">
                <ShieldCheck size={18} />
              </div>
              <p className="text-sm font-semibold text-[#17243B]">
                Your data matters
              </p>
              <p className="mt-1 text-xs leading-5 text-[#7C8490]">
                Your financial documents should only be shared with
                authorised parties.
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
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#17243B]">
                  Borrower Account
                </p>
                <p className="text-xs text-[#9299A5]">Business owner</p>
              </div>
              <ChevronDown size={16} className="ml-auto text-[#9299A5]" />
            </div>
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1">
          {/* Topbar */}
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#E5DED2] bg-[#FCF9F4]/95 px-5 backdrop-blur-md md:px-9">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-[#17243B] lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={21} />
              </button>
              <div>
                <p className="text-xs text-[#9299A5]">
                  Borrower workspace / Documents
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[#17243B]">
                  Document Centre
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 md:gap-5">
              <button
                className="relative rounded-full border border-[#E5DED2] bg-white p-2.5 text-[#697386] hover:text-[#17243B]"
                aria-label="Notifications"
              >
                <Bell size={17} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#C59B43]" />
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8DFD0] text-xs font-bold text-[#735B35]">
                  KS
                </div>
                <span className="text-sm font-medium text-[#39445A]">
                  My Account
                </span>
                <ChevronDown size={15} className="text-[#9299A5]" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] px-5 py-8 md:px-9 md:py-10">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#A1844D]">
                  <span className="h-px w-7 bg-[#C59B43]" />
                  Your secure repository
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-[#0B162C] md:text-[36px]">
                  Documents
                  <span className="text-[#C59B43]"> & verification</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#7B8492]">
                  Keep your business and financial documents organised.
                  Track verification and submit any missing information.
                </p>
              </div>

              <button
                onClick={() => openUpload()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#172B4B]"
              >
                <Upload size={16} />
                Upload document
              </button>
            </div>

            {/* Demo notice */}
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#E9DFC9] bg-[#F8F2E7] px-4 py-3.5">
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0 text-[#A47C35]"
              />
              <div className="text-xs leading-5 text-[#776747]">
                <span className="font-semibold text-[#6E542B]">
                  Demo environment.
                </span>{" "}
                Documents displayed here include sample records. Files you
                upload are held only in this page's temporary browser state
                and are not submitted to the UdyamFlow backend.
              </div>
            </div>

            {/* Summary cards */}
            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-5 shadow-[0_3px_15px_rgba(29,37,55,0.025)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#818A98]">
                    Total documents
                  </span>
                  <div className="rounded-xl bg-[#F3EFE8] p-2.5 text-[#9B783A]">
                    <FolderOpen size={18} />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight text-[#17243B]">
                  {documents.length.toString().padStart(2, "0")}
                </p>
                <p className="mt-1 text-xs text-[#9299A5]">
                  Documents in your workspace
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-5 shadow-[0_3px_15px_rgba(29,37,55,0.025)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#818A98]">
                    Verified
                  </span>
                  <div className="rounded-xl bg-[#EAF3EC] p-2.5 text-[#39815B]">
                    <FileCheck2 size={18} />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight text-[#26734E]">
                  {verifiedCount.toString().padStart(2, "0")}
                </p>
                <p className="mt-1 text-xs text-[#9299A5]">
                  Successfully reviewed
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-5 shadow-[0_3px_15px_rgba(29,37,55,0.025)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#818A98]">
                    Under review
                  </span>
                  <div className="rounded-xl bg-[#FBF3E4] p-2.5 text-[#A47C35]">
                    <FileClock size={18} />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight text-[#9A6B1D]">
                  {pendingCount.toString().padStart(2, "0")}
                </p>
                <p className="mt-1 text-xs text-[#9299A5]">
                  Awaiting verification
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-5 shadow-[0_3px_15px_rgba(29,37,55,0.025)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#818A98]">
                    Action required
                  </span>
                  <div className="rounded-xl bg-[#FBECE8] p-2.5 text-[#AE5949]">
                    <FileWarning size={18} />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight text-[#AE5949]">
                  {actionCount.toString().padStart(2, "0")}
                </p>
                <p className="mt-1 text-xs text-[#9299A5]">
                  Needs your attention
                </p>
              </div>
            </div>

            {/* Verification progress */}
            <div className="mt-6 rounded-2xl border border-[#E8E0D5] bg-white p-5 md:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-semibold text-[#17243B]">
                    Document verification progress
                  </h3>
                  <p className="mt-1 text-xs text-[#9299A5]">
                    Overview of your current document review status
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#26734E]">
                  {documents.length
                    ? Math.round((verifiedCount / documents.length) * 100)
                    : 0}
                  % verified
                </span>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#F0ECE5]">
                <div
                  className="h-full rounded-full bg-[#26734E] transition-all"
                  style={{
                    width: `${
                      documents.length
                        ? (verifiedCount / documents.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#7B8492]">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#39815B]" />
                  Verified ({verifiedCount})
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#D5A74D]" />
                  Under review ({pendingCount})
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#C97562]" />
                  Action required ({actionCount})
                </span>
              </div>
            </div>

            {/* Document list */}
            <div className="mt-8">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h2 className="text-xl font-semibold text-[#17243B]">
                    Your documents
                  </h2>
                  <p className="mt-1 text-xs text-[#9299A5]">
                    Manage and review your submitted documents
                  </p>
                </div>

                <div className="relative w-full md:max-w-[280px]">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A6B0]"
                  />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search documents..."
                    className="w-full rounded-xl border border-[#E5DED2] bg-white py-3 pl-10 pr-4 text-sm text-[#17243B] outline-none transition placeholder:text-[#A0A6B0] focus:border-[#C59B43]"
                  />
                </div>
              </div>

              {/* Category filters */}
              <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
                {["All documents", ...categories].map((category) => (
                  <button
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${
                      activeCategory === category
                        ? "border-[#0B162C] bg-[#0B162C] text-white"
                        : "border-[#E5DED2] bg-white text-[#7B8492] hover:border-[#C59B43] hover:text-[#17243B]"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-[#E8E0D5] bg-white">
                <div className="hidden grid-cols-[minmax(220px,1.6fr)_1fr_1fr_1fr_auto] gap-4 border-b border-[#EEE9E1] bg-[#FAF8F4] px-6 py-4 text-[10px] font-semibold uppercase tracking-[1.3px] text-[#969184] lg:grid">
                  <span>Document name</span>
                  <span>Category</span>
                  <span>Uploaded</span>
                  <span>Status</span>
                  <span className="text-right">Actions</span>
                </div>

                {filteredDocuments.length === 0 ? (
                  <div className="px-6 py-16 text-center">
                    <FolderOpen
                      size={30}
                      className="mx-auto text-[#B8AD9C]"
                    />
                    <p className="mt-3 text-sm font-semibold text-[#17243B]">
                      No documents found
                    </p>
                    <p className="mt-1 text-xs text-[#9299A5]">
                      Try another search or category.
                    </p>
                  </div>
                ) : (
                  filteredDocuments.map((doc) => {
                    const CategoryIcon = categoryIcons[doc.category];

                    return (
                      <div
                        key={doc.id}
                        className="grid gap-3 border-b border-[#F0ECE5] px-5 py-5 last:border-0 hover:bg-[#FEFDFB] md:px-6 lg:grid-cols-[minmax(220px,1.6fr)_1fr_1fr_1fr_auto] lg:items-center lg:gap-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#EAE2D5] bg-[#F8F4EC] text-[#9B783A]">
                            <FileText size={19} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#26334A]">
                              {doc.name}
                            </p>
                            <p className="mt-1 text-xs text-[#9299A5]">
                              {doc.description} · {doc.size}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-[#737C8B]">
                          <CategoryIcon size={15} className="text-[#A58A59]" />
                          {doc.category}
                        </div>

                        <div className="text-xs text-[#737C8B]">
                          <span className="mr-2 text-[#A0A6B0] lg:hidden">
                            Uploaded:
                          </span>
                          {doc.date}
                        </div>

                        <div>
                          <StatusBadge status={doc.status} />
                        </div>

                        <div className="flex items-center gap-2 lg:justify-end">
                          <button
                            onClick={() => setSelectedDocument(doc)}
                            title="View details"
                            className="rounded-lg border border-[#E8E0D5] p-2.5 text-[#788292] transition hover:border-[#C59B43] hover:text-[#9B783A]"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => downloadDocument(doc)}
                            title="Download"
                            className="rounded-lg border border-[#E8E0D5] p-2.5 text-[#788292] transition hover:border-[#C59B43] hover:text-[#9B783A]"
                          >
                            <Download size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <p className="mt-3 text-right text-[11px] text-[#A0A6B0]">
                Showing {filteredDocuments.length} of {documents.length}{" "}
                documents
              </p>
            </div>

            {/* Upload section */}
            <div className="mt-9 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#A1844D]">
                      Document submission
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-[#17243B]">
                      Add a new document
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-[#9299A5]">
                      Select a category and upload a supporting document.
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F5EFE3] p-3 text-[#A1844D]">
                    <Upload size={20} />
                  </div>
                </div>

                <label className="mt-5 block text-xs font-semibold text-[#586275]">
                  Document category
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) =>
                    setUploadCategory(e.target.value as Category)
                  }
                  className="mt-2 w-full rounded-xl border border-[#E5DED2] bg-[#FFFEFC] px-4 py-3 text-sm text-[#26334A] outline-none focus:border-[#C59B43]"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => openUpload()}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#CFC3AE] bg-[#FCFAF6] px-4 py-6 text-sm font-medium text-[#8B744B] transition hover:border-[#B18B47] hover:bg-[#F8F3E9]"
                >
                  <Plus size={17} />
                  Choose a file to upload
                </button>

                <p className="mt-3 text-center text-[11px] text-[#A0A6B0]">
                  Supported formats: PDF, JPG, PNG, WEBP · Maximum size: 10 MB
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileSelection}
                  className="hidden"
                />

                {uploadMessage && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F5F1E8] px-3 py-3 text-xs leading-5 text-[#80683C]">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{uploadMessage}</span>
                    <button
                      onClick={() => setUploadMessage("")}
                      className="ml-auto"
                      aria-label="Dismiss message"
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E8E0D5] bg-[#F7F2E9] p-6 md:p-7">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC9] text-[#9B783A]">
                  <ShieldCheck size={21} />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#17243B]">
                  Before you upload
                </h3>
                <p className="mt-2 text-xs leading-6 text-[#7D776C]">
                  A few simple checks can help keep your document submission
                  clear and complete.
                </p>

                <ul className="mt-5 space-y-4">
                  {[
                    "Make sure all text is clearly readable.",
                    "Upload the complete document, including relevant pages.",
                    "Check that names and details are consistent.",
                    "Use a recent statement where one is requested.",
                  ].map((tip) => (
                    <li
                      key={tip}
                      className="flex items-start gap-3 text-xs leading-5 text-[#656D79]"
                    >
                      <CheckCircle2
                        size={16}
                        className="mt-0.5 shrink-0 text-[#9B783A]"
                      />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Required documents */}
            <div className="mt-8 rounded-2xl border border-[#E8E0D5] bg-white p-6 md:p-7">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-lg font-semibold text-[#17243B]">
                    Commonly requested documents
                  </h3>
                  <p className="mt-1 text-xs text-[#9299A5]">
                    A general checklist for your lending application
                  </p>
                </div>
                <span className="w-fit rounded-full border border-[#E9DFC9] bg-[#F8F2E7] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#92713A]">
                  Reference checklist
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    title: "Identity proof",
                    detail: "Aadhaar or other accepted ID",
                    icon: UserRound,
                  },
                  {
                    title: "Business proof",
                    detail: "Registration or business details",
                    icon: BriefcaseBusiness,
                  },
                  {
                    title: "Bank statements",
                    detail: "Recent account statements",
                    icon: Landmark,
                  },
                  {
                    title: "Income records",
                    detail: "Income or financial statements",
                    icon: Receipt,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl border border-[#EEE9E1] bg-[#FFFEFC] p-4"
                    >
                      <Icon size={19} className="text-[#A1844D]" />
                      <p className="mt-3 text-sm font-semibold text-[#344057]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#9299A5]">
                        {item.detail}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 border-t border-[#EEE9E1] pt-4 text-[11px] leading-5 text-[#9299A5]">
                The actual documents required depend on the lender, loan
                product and your application. This checklist is for general
                guidance only.
              </p>
            </div>

            {/* Footer */}
            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[11px] text-[#9AA0A9] sm:flex-row">
              <p>© 2026 UdyamFlow. Built on trust and transparency.</p>
              <div className="flex gap-5">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={13} />
                  Secure document workspace
                </span>
                <span>Help & Support</span>
              </div>
            </footer>
          </div>
        </section>
      </div>

      {/* Document details modal */}
      {selectedDocument && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B162C]/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDocument(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E8E0D5] bg-[#FFFEFC] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EFE3] text-[#9B783A]">
                <FileText size={21} />
              </div>
              <button
                onClick={() => setSelectedDocument(null)}
                className="rounded-lg p-2 text-[#9299A5] hover:bg-[#F5F1E9]"
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            <h3 className="mt-5 text-lg font-semibold text-[#17243B]">
              {selectedDocument.name}
            </h3>
            <p className="mt-1 text-xs text-[#9299A5]">
              {selectedDocument.description}
            </p>

            <div className="mt-5 space-y-4 rounded-xl border border-[#EEE9E1] bg-[#FAF8F4] p-4">
              <div className="flex justify-between gap-4 text-xs">
                <span className="text-[#9299A5]">Category</span>
                <span className="font-medium text-[#344057]">
                  {selectedDocument.category}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-xs">
                <span className="text-[#9299A5]">Uploaded on</span>
                <span className="font-medium text-[#344057]">
                  {selectedDocument.date}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-xs">
                <span className="text-[#9299A5]">File size</span>
                <span className="font-medium text-[#344057]">
                  {selectedDocument.size}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-[#9299A5]">Verification</span>
                <StatusBadge status={selectedDocument.status} />
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-5 text-[#9299A5]">
              {selectedDocument.file
                ? "This file was selected during this demo session. It has not been uploaded to the backend."
                : "This is a sample document record. The original file is not attached in this demo."}
            </p>

            <div className="mt-5 flex gap-3">
              <button
                onClick={() => setSelectedDocument(null)}
                className="flex-1 rounded-xl border border-[#E5DED2] px-4 py-3 text-sm font-medium text-[#657084] hover:bg-[#F8F5EF]"
              >
                Close
              </button>
              <button
                onClick={() => downloadDocument(selectedDocument)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B162C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#172B4B]"
              >
                <Download size={15} />
                Download
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

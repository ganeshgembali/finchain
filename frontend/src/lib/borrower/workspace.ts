import type { BorrowerProfile, LoanRecord, LoanProduct } from "../api/udyamflow";

export type BorrowerDocument = {
  id: string;
  name: string;
  category: "IDENTITY" | "BUSINESS" | "FINANCIAL" | "OTHER";
  fileName: string;
  fileSize: number;
  mimeType: string;
  addedAt: string;
  status: "READY" | "REVIEW_REQUIRED";
};

export type RepaymentEntry = {
  id: string;
  loanId: string;
  installment: number;
  dueDate: string;
  amount: number;
  status: "UPCOMING" | "PAID";
  paidAt?: string;
  note?: string;
};

export type BorrowerWorkspace = {
  profile: BorrowerProfile;
  loans: LoanRecord[];
  documents: BorrowerDocument[];
  repayments: RepaymentEntry[];
  updatedAt: string;
};

export const borrowerProducts: LoanProduct[] = [
  {
    id: "product-working-capital",
    productId: "WORKING_CAPITAL_FLEXI",
    name: "Working Capital Flexi",
    description: "Flexible funds for inventory, operating expenses and seasonal demand.",
    minimumAmount: 50000,
    maximumAmount: 2500000,
    minimumTenureMonths: 3,
    maximumTenureMonths: 24,
    isActive: true,
  },
  {
    id: "product-equipment",
    productId: "EQUIPMENT_FINANCE",
    name: "Equipment Finance",
    description: "Finance machinery, tools and business equipment upgrades.",
    minimumAmount: 100000,
    maximumAmount: 5000000,
    minimumTenureMonths: 6,
    maximumTenureMonths: 48,
    isActive: true,
  },
  {
    id: "product-business-expansion",
    productId: "BUSINESS_EXPANSION",
    name: "Business Expansion Loan",
    description: "Capital for opening a new location or expanding existing operations.",
    minimumAmount: 200000,
    maximumAmount: 7500000,
    minimumTenureMonths: 12,
    maximumTenureMonths: 60,
    isActive: true,
  },
];

const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

function makeDefaultWorkspace(userKey: string): BorrowerWorkspace {
  const profile: BorrowerProfile = {
    id: `profile-${userKey}`,
    userId: userKey,
    businessName: "Aarohi Textiles & Crafts",
    businessType: "PROPRIETORSHIP",
    yearsOperating: 5,
    monthlyRevenue: 485000,
    monthlyBusinessExpenses: 312000,
    existingMonthlyEmi: 28500,
    estimatedMonthlyCashFlow: 173000,
    city: "Hyderabad",
    state: "Telangana",
    postalCode: "500081",
    addressLine1: "Plot 18, Industrial Estate",
    addressLine2: "Madhapur",
    udyamRegistrationNumber: "UDYAM-TS-02-0012345",
    panMasked: "ABCDE•••F",
    gstinMasked: "36ABCDE•••••1Z5",
  };

  const loans: LoanRecord[] = [
    {
      id: "UDF-2026-0184",
      loanNumber: "UDF-2026-0184",
      product: { productId: "WORKING_CAPITAL_FLEXI", name: "Working Capital Flexi" },
      requestedAmount: 850000,
      purpose: "Inventory purchase and seasonal working capital for the festive quarter.",
      tenureMonths: 18,
      applicationDate: daysAgo(4),
      status: "PENDING_LENDER_DECISION",
      assessmentStatus: "COMPLETED",
      assessmentMessage: "Your application assessment is complete and awaiting lender review.",
      cibil: { score: 748, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: {
        defaultProbability: 0.082,
        riskCategory: "LOW",
        recommendation: { amount: 800000, manualReviewRequired: false, reason: "Stable operating cash flow and business vintage." },
        explanation: { summary: "The business profile indicates consistent monthly cash flow and established operating history.", topFactors: [{ feature: "Operating cash flow", impact: "positive" }, { feature: "Business vintage", impact: "positive" }, { feature: "Existing EMI obligations", impact: "moderate" }] },
      },
    },
    {
      id: "UDF-2026-0142",
      loanNumber: "UDF-2026-0142",
      product: { productId: "EQUIPMENT_FINANCE", name: "Equipment Finance" },
      requestedAmount: 620000,
      approvedAmount: 600000,
      interestRate: 13.5,
      purpose: "Purchase of two industrial embroidery machines.",
      tenureMonths: 36,
      applicationDate: daysAgo(38),
      status: "APPROVED",
      assessmentStatus: "COMPLETED",
      assessmentMessage: "The lender has approved this application.",
      cibil: { score: 732, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: {
        defaultProbability: 0.116,
        riskCategory: "MEDIUM",
        recommendation: { amount: 600000, manualReviewRequired: true, reason: "A lender reviewed the application and approved a lower amount." },
        explanation: { summary: "The assessment indicates manageable obligations subject to a lender's final review.", topFactors: [{ feature: "Operating cash flow", impact: "positive" }, { feature: "Existing EMI obligations", impact: "moderate" }] },
      },
    },
    {
      id: "UDF-2026-0098",
      loanNumber: "UDF-2026-0098",
      product: { productId: "WORKING_CAPITAL_FLEXI", name: "Working Capital Flexi" },
      requestedAmount: 400000,
      purpose: "Raw materials and supplier payments.",
      tenureMonths: 12,
      applicationDate: daysAgo(92),
      status: "REJECTED",
      assessmentStatus: "COMPLETED",
      assessmentMessage: "The lender was unable to approve this application at the time.",
      cibil: { score: null, source: "NOT_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: {
        defaultProbability: 0.247,
        riskCategory: "HIGH",
        recommendation: { amount: null, manualReviewRequired: true, reason: "Additional review of business obligations was recommended." },
        explanation: { summary: "The assessment identified higher existing obligations relative to the available cash-flow profile.", topFactors: [{ feature: "Existing EMI obligations", impact: "negative" }, { feature: "Cash flow buffer", impact: "moderate" }] },
      },
    },
  ];

  return { profile, loans, documents: [], repayments: [], updatedAt: new Date().toISOString() };
}

function storageKey(userKey: string) {
  return `udyamflow.borrower.workspace.v2.${encodeURIComponent(userKey || "guest")}`;
}

export function getBorrowerWorkspace(userKey: string): BorrowerWorkspace {
  const fallback = makeDefaultWorkspace(userKey || "guest");
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey(userKey));
    if (!raw) {
      const initial = {
        ...fallback,
        loans: mergeLoanRecords(getSharedLoanApplicationsForBorrower(userKey), fallback.loans),
      };
      window.localStorage.setItem(storageKey(userKey), JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<BorrowerWorkspace>;
    return {
      ...fallback,
      ...parsed,
      profile: { ...fallback.profile, ...(parsed.profile || {}) },
      // The shared application store is authoritative for submissions and lender decisions.
      // This lets the same browser show the same record after switching from borrower to lender.
      loans: mergeLoanRecords(
        getSharedLoanApplicationsForBorrower(userKey),
        Array.isArray(parsed.loans) ? parsed.loans : fallback.loans,
      ),
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      repayments: Array.isArray(parsed.repayments) ? parsed.repayments : [],
    };
  } catch {
    return fallback;
  }
}

export function saveBorrowerWorkspace(userKey: string, workspace: BorrowerWorkspace) {
  if (typeof window === "undefined") return;
  try {
    const next = { ...workspace, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(storageKey(userKey), JSON.stringify(next));
  } catch (error) {
    console.error("Unable to save borrower workspace", error);
  }
}

export function updateBorrowerWorkspace(
  userKey: string,
  updater: (current: BorrowerWorkspace) => BorrowerWorkspace,
): BorrowerWorkspace {
  const next = updater(getBorrowerWorkspace(userKey));
  saveBorrowerWorkspace(userKey, next);
  return next;
}

export function createLocalLoan(input: {
  product: LoanProduct;
  requestedAmount: number;
  tenureMonths: number;
  purpose: string;
  cibilScore?: number;
}): LoanRecord {
  const now = new Date();
  const number = `UDF-${now.getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const cashFlowStrength = input.requestedAmount <= 5 * 173000 ? 0.88 : 0.79;
  const probability = Math.max(0.045, Math.min(0.34, 0.19 - cashFlowStrength * 0.11 + input.tenureMonths / 600));
  const category = probability < 0.11 ? "LOW" : probability < 0.2 ? "MEDIUM" : "HIGH";
  return {
    id: number,
    loanNumber: number,
    product: { id: input.product.id, productId: input.product.productId, name: input.product.name },
    requestedAmount: input.requestedAmount,
    purpose: input.purpose,
    tenureMonths: input.tenureMonths,
    applicationDate: now.toISOString(),
    status: "PENDING_LENDER_DECISION",
    assessmentStatus: "COMPLETED",
    assessmentMessage: "Your application assessment is complete and is ready for lender review.",
    _localOnly: true,
    cibil: { score: input.cibilScore ?? null, source: input.cibilScore ? "BORROWER_PROVIDED" : "NOT_PROVIDED", verificationStatus: "UNVERIFIED" },
    risk: {
      defaultProbability: probability,
      riskCategory: category,
      recommendation: { amount: Math.round(input.requestedAmount * (category === "LOW" ? 0.95 : category === "MEDIUM" ? 0.85 : 0.65)), manualReviewRequired: category !== "LOW", reason: "Indicative assessment based on the saved business cash-flow profile." },
      explanation: { summary: "Your application has been assessed using the business information available in your profile. A lender makes the final decision.", topFactors: [{ feature: "Estimated business cash flow", impact: "positive" }, { feature: "Requested amount and tenure", impact: "moderate" }, { feature: "Existing monthly obligations", impact: "review" }] },
    },
  };
}

export function isLocalOnlyLoan(loan: LoanRecord): boolean {
  return loan._localOnly === true;
}

export function mergeLoanRecords(primary: LoanRecord[], secondary: LoanRecord[]): LoanRecord[] {
  const seen = new Set<string>();
  return [...primary, ...secondary].filter((loan) => {
    const key = String(loan.id || loan.loanNumber);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => new Date(b.applicationDate || 0).getTime() - new Date(a.applicationDate || 0).getTime());
}


/** Shared browser-local queue used when the backend is unavailable or intentionally bypassed. */
const SHARED_LOAN_APPLICATIONS_KEY = "udyamflow.shared.loan-applications.v1";
export const SHARED_LOAN_APPLICATIONS_EVENT = "udyamflow:shared-loan-applications-updated";

export type SharedLoanApplication = LoanRecord & {
  _localOnly: true;
  borrowerOwnerId: string;
  borrowerOwnerEmail: string;
  borrowerName: string;
  borrowerProfileSnapshot: BorrowerProfile;
  submissionResponse: Record<string, unknown>;
  decision?: {
    decision: "APPROVE" | "REJECT";
    status: "APPROVED" | "REJECTED";
    approvedAmount?: number;
    notes: string;
    decidedAt: string;
    lenderName?: string;
    lenderEmail?: string;
  };
};

function readSharedLoanApplications(): SharedLoanApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SHARED_LOAN_APPLICATIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is SharedLoanApplication =>
      Boolean(item && typeof item === "object" && typeof (item as LoanRecord).id === "string"),
    ) : [];
  } catch (error) {
    console.error("Unable to read shared loan applications", error);
    return [];
  }
}

function writeSharedLoanApplications(applications: SharedLoanApplication[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SHARED_LOAN_APPLICATIONS_KEY, JSON.stringify(applications));
    window.dispatchEvent(new Event(SHARED_LOAN_APPLICATIONS_EVENT));
  } catch (error) {
    console.error("Unable to save shared loan applications", error);
    throw new Error("This browser could not save the application. Check available local storage space and try again.");
  }
}

export function getSharedLoanApplications(): SharedLoanApplication[] {
  return readSharedLoanApplications().sort((a, b) =>
    new Date(b.applicationDate || 0).getTime() - new Date(a.applicationDate || 0).getTime(),
  );
}

export function getSharedLoanApplicationsForBorrower(userKey: string): SharedLoanApplication[] {
  const normalized = String(userKey || "").trim().toLowerCase();
  if (!normalized) return [];
  return getSharedLoanApplications().filter((loan) =>
    String(loan.borrowerOwnerId || "").toLowerCase() === normalized ||
    String(loan.borrowerOwnerEmail || "").toLowerCase() === normalized,
  );
}

export function saveSharedLoanApplication(application: SharedLoanApplication): void {
  const current = readSharedLoanApplications();
  writeSharedLoanApplications([
    application,
    ...current.filter((item) => item.id !== application.id),
  ]);
}

export function updateSharedLoanApplication(
  loanId: string,
  updater: (current: SharedLoanApplication) => SharedLoanApplication,
): SharedLoanApplication | null {
  const current = readSharedLoanApplications();
  const index = current.findIndex((item) => item.id === loanId || item.loanNumber === loanId);
  if (index < 0) return null;
  const updated = updater(current[index]);
  const next = [...current];
  next[index] = updated;
  writeSharedLoanApplications(next);
  return updated;
}

export function isSharedLoanApplication(loan: LoanRecord): loan is SharedLoanApplication {
  return loan._localOnly === true && typeof loan.borrowerOwnerId === "string";
}

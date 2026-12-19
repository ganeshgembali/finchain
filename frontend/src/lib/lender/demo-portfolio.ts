import type { AuthUser } from "../auth/client";
import type { BorrowerProfile, LoanRecord } from "../api/udyamflow";

const STORAGE_KEY = "udyamflow.lender.demo-portfolio.v1";
const UPDATED_EVENT = "udyamflow:demo-applications-updated";

type DemoPortfolio = { version: 1; applications: LoanRecord[] };

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function seedApplications(): LoanRecord[] {
  return [
    {
      id: "UDF-2026-0184", loanNumber: "UDF-2026-0184", borrowerId: "demo-borrower-001",
      product: { productId: "WORKING_CAPITAL_FLEXI", name: "Working Capital Flexi" },
      requestedAmount: 850000, purpose: "Inventory purchase and seasonal working capital for the festive quarter.",
      tenureMonths: 18, applicationDate: daysAgo(2), status: "PENDING_LENDER_DECISION",
      assessmentStatus: "COMPLETED", assessmentMessage: "Assessment completed and awaiting lender review.",
      monthlyIncome: 485000, existingMonthlyObligations: 28500,
      cibil: { score: 748, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: { defaultProbability: 0.082, riskCategory: "LOW", recommendation: { amount: 800000, manualReviewRequired: false, reason: "Stable operating cash flow and established business vintage." }, explanation: { summary: "The business profile indicates consistent monthly cash flow and an established operating history.", topFactors: [{ feature: "Operating cash flow", impact: "positive" }, { feature: "Business vintage", impact: "positive" }, { feature: "Existing EMI obligations", impact: "moderate" }] } },
      review: { borrower: { id: "demo-borrower-001", name: "Demo Borrower", businessName: "Aarohi Textiles & Crafts", email: "borrower@udyamflow.demo", businessType: "PROPRIETORSHIP", city: "Hyderabad", state: "Telangana", panMasked: "ABCDE•••F" }, financials: { monthlyRevenue:  485000, monthlyBusinessExpenses: 312000, existingMonthlyEmi: 28500, estimatedMonthlyCashFlow: 173000 } },
      _demoRecord: true,
    },
    {
      id: "UDF-2026-0217", loanNumber: "UDF-2026-0217", borrowerId: "demo-borrower-002",
      product: { productId: "EQUIPMENT_FINANCE", name: "Equipment Finance" },
      requestedAmount: 1250000, purpose: "Purchase an automated packaging machine and increase production capacity.",
      tenureMonths: 36, applicationDate: daysAgo(1), status: "PENDING_LENDER_DECISION",
      assessmentStatus: "NEEDS_REVIEW", assessmentMessage: "Additional manual review is recommended.", monthlyIncome: 610000, existingMonthlyObligations: 38000,
      cibil: { score: 712, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: { defaultProbability: 0.146, riskCategory: "MEDIUM", recommendation: { amount: 1000000, manualReviewRequired: true, reason: "Verify recent revenue and supporting equipment quotations." }, explanation: { summary: "Repayment capacity appears adequate, but recent revenue variation requires a closer review.", topFactors: [{ feature: "Revenue variation", impact: "increases risk" }, { feature: "Operating history", impact: "reduces risk" }] } },
      review: { borrower: { id: "demo-borrower-002", name: "Meera Sharma", businessName: "Meera Foods & Spices", email: "meera.sharma@example.test", phone: "+91 97XXXXXX42", businessType: "FOOD_PROCESSING", city: "Bengaluru", state: "Karnataka", panMasked: "BCDEF****G" }, financials: { monthlyRevenue: 610000, monthlyBusinessExpenses: 390000, existingMonthlyEmi: 38000, estimatedMonthlyCashFlow: 182000 } },
      _demoRecord: true,
    },
    {
      id: "UDF-2026-0198", loanNumber: "UDF-2026-0198", borrowerId: "demo-borrower-003",
      product: { productId: "BUSINESS_EXPANSION", name: "Business Expansion Loan" },
      requestedAmount: 540000, purpose: "Open a second retail outlet and purchase initial inventory.",
      tenureMonths: 24, applicationDate: daysAgo(4), status: "PENDING_LENDER_DECISION", assessmentStatus: "COMPLETED",
      monthlyIncome: 310000, existingMonthlyObligations: 12000,
      cibil: { score: 781, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: { defaultProbability: 0.061, riskCategory: "LOW", recommendation: { amount: 540000, manualReviewRequired: false, reason: "Positive cash flow and low existing obligations." }, explanation: { summary: "The available financial snapshot indicates a healthy operating cash-flow buffer.", topFactors: [{ feature: "Low existing obligations", impact: "reduces risk" }, { feature: "Positive cash flow", impact: "reduces risk" }] } },
      review: { borrower: { id: "demo-borrower-003", name: "Rahul Verma", businessName: "RV Home Essentials", email: "rahul.verma@example.test", phone: "+91 99XXXXXX13", businessType: "RETAIL", city: "Vijayawada", state: "Andhra Pradesh", panMasked: "CDEFG****H" }, financials: { monthlyRevenue: 310000, monthlyBusinessExpenses: 180000, existingMonthlyEmi: 12000, estimatedMonthlyCashFlow: 118000 } },
      _demoRecord: true,
    },
    {
      id: "UDF-2026-0151", loanNumber: "UDF-2026-0151", borrowerId: "demo-borrower-004",
      product: { productId: "MICRO_ENTERPRISE", name: "Micro Enterprise Loan" },
      requestedAmount: 300000, approvedAmount: 300000, purpose: "Upgrade workshop tools and improve production infrastructure.",
      tenureMonths: 12, applicationDate: daysAgo(15), status: "APPROVED", assessmentStatus: "COMPLETED",
      monthlyIncome: 220000, existingMonthlyObligations: 9000,
      cibil: { score: 735, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: { defaultProbability: 0.104, riskCategory: "LOW", recommendation: { amount: 300000, manualReviewRequired: false }, explanation: { summary: "The available cash-flow snapshot supports the approved facility." } },
      review: { borrower: { id: "demo-borrower-004", name: "Ananya Rao", businessName: "Ananya Precision Works", email: "ananya.rao@example.test", businessType: "SMALL_MANUFACTURING", city: "Coimbatore", state: "Tamil Nadu" }, financials: { monthlyRevenue: 220000, monthlyBusinessExpenses: 131000, existingMonthlyEmi: 9000, estimatedMonthlyCashFlow: 80000 } },
      decisionNotes: "Approved after review of the submitted business cash-flow details.", decisionDate: daysAgo(12), _demoRecord: true,
    },
    {
      id: "UDF-2026-0126", loanNumber: "UDF-2026-0126", borrowerId: "demo-borrower-005",
      product: { productId: "WORKING_CAPITAL_FLEXI", name: "Working Capital Flexi" },
      requestedAmount: 675000, purpose: "Maintain seasonal inventory and meet supplier payments.",
      tenureMonths: 24, applicationDate: daysAgo(25), status: "REJECTED", assessmentStatus: "COMPLETED",
      monthlyIncome: 280000, existingMonthlyObligations: 47000,
      cibil: { score: 654, source: "BORROWER_PROVIDED", verificationStatus: "UNVERIFIED" },
      risk: { defaultProbability: 0.284, riskCategory: "HIGH", recommendation: { amount: null, manualReviewRequired: true, reason: "High existing obligations and volatile cash flow warrant caution." }, explanation: { summary: "Existing obligations leave a limited monthly repayment buffer." } },
      review: { borrower: { id: "demo-borrower-005", name: "Kiran Patel", businessName: "KP Agro Supplies", email: "kiran.patel@example.test", businessType: "AGRI_TRADING", city: "Nashik", state: "Maharashtra" }, financials: { monthlyRevenue: 280000, monthlyBusinessExpenses: 205000, existingMonthlyEmi: 47000, estimatedMonthlyCashFlow: 28000 } },
      decisionNotes: "Not approved due to limited repayment headroom based on the available snapshot.", decisionDate: daysAgo(22), _demoRecord: true,
    },
  ];
}

function readStore(): DemoPortfolio {
  const seeds = seedApplications();
  if (typeof window === "undefined") return { version: 1, applications: seeds };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = { version: 1 as const, applications: seeds };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DemoPortfolio>;
    const saved = Array.isArray(parsed.applications) ? parsed.applications : [];
    const ids = new Set(saved.map((application) => application.id));
    const applications = [...saved, ...seeds.filter((application) => !ids.has(application.id))];
    return { version: 1, applications };
  } catch {
    const initial = { version: 1 as const, applications: seeds };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function writeStore(applications: LoanRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, applications } satisfies DemoPortfolio));
  window.dispatchEvent(new Event(UPDATED_EVENT));
}

export function getDemoLenderApplications(): LoanRecord[] {
  const store = readStore();
  if (typeof window !== "undefined") {
    // Persist newly introduced seed records without replacing decisions already made by the lender.
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
  return [...store.applications].sort((a, b) => new Date(b.applicationDate || 0).getTime() - new Date(a.applicationDate || 0).getTime());
}

export function saveDemoBorrowerApplication(
  loan: LoanRecord,
  user: AuthUser | null,
  profile: BorrowerProfile | null,
) {
  const existing = getDemoLenderApplications();
  const borrowerId = user?.id || loan.borrowerId || "demo-borrower";
  const application: LoanRecord = {
    ...loan,
    borrowerId,
    _demoRecord: true,
    review: {
      borrower: {
        id: borrowerId,
        name: user?.name || "Borrower",
        email: user?.email || "",
        businessName: profile?.businessName || "Business name not supplied",
        businessType: profile?.businessType || "Not supplied",
        city: profile?.city || "",
        state: profile?.state || "",
        panMasked: profile?.panMasked || "",
      },
      financials: {
        monthlyRevenue: profile?.monthlyRevenue ?? 0,
        monthlyBusinessExpenses: profile?.monthlyBusinessExpenses ?? 0,
        existingMonthlyEmi: profile?.existingMonthlyEmi ?? 0,
        estimatedMonthlyCashFlow: profile?.estimatedMonthlyCashFlow ?? 0,
      },
    },
  };
  const next = [application, ...existing.filter((item) => item.id !== loan.id)];
  writeStore(next);
}

export function recordDemoLenderDecision(
  loanId: string,
  decision: "APPROVE" | "REJECT",
  approvedAmount: number | undefined,
  decisionNotes: string,
): LoanRecord[] {
  const current = getDemoLenderApplications();
  const selected = current.find((loan) => loan.id === loanId);
  const next = current.map((loan) => loan.id !== loanId ? loan : {
    ...loan,
    status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
    ...(decision === "APPROVE" && approvedAmount !== undefined ? { approvedAmount } : {}),
    decisionNotes,
    decisionDate: new Date().toISOString(),
    decisionBy: "Lender",
  });
  writeStore(next);

  // Keep the matching borrower workspace in sync when it exists in this browser.
  if (typeof window !== "undefined" && selected?.borrowerId) {
    const workspaceKey = `udyamflow.borrower.workspace.v2.${encodeURIComponent(selected.borrowerId)}`;
    try {
      const raw = window.localStorage.getItem(workspaceKey);
      if (raw) {
        const workspace = JSON.parse(raw) as { loans?: LoanRecord[] };
        if (Array.isArray(workspace.loans)) {
          workspace.loans = workspace.loans.map((loan) => loan.id !== loanId ? loan : {
            ...loan,
            status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
            ...(decision === "APPROVE" && approvedAmount !== undefined ? { approvedAmount } : {}),
            assessmentMessage: decision === "APPROVE" ? "The lender has approved this application." : "The lender has declined this application.",
          });
          window.localStorage.setItem(workspaceKey, JSON.stringify(workspace));
        }
      }
    } catch {
      // A malformed borrower workspace must not block saving the lender decision.
    }
  }
  return next;
}

export function isDemoPortfolioUpdateEvent(event: Event): boolean {
  return event.type === UPDATED_EVENT;
}

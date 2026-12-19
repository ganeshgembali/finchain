import { API_BASE_URL } from "../auth/client";

export type AuthorizedFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  requestId?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  requestId?: string;

  constructor(message: string, status: number, error?: ApiEnvelope<unknown>["error"], requestId?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = error?.code;
    this.details = error?.details;
    this.requestId = requestId;
  }
}

export async function apiRequest<T>(
  authorizedFetch: AuthorizedFetch,
  path: string,
  init: RequestInit = {},
): Promise<{ data: T; meta?: ApiEnvelope<T>["meta"]; message?: string; requestId?: string }> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await authorizedFetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: init.cache ?? "no-store",
  });

  const raw = await response.text();
  let envelope: ApiEnvelope<T> | null = null;
  try {
    envelope = raw ? (JSON.parse(raw) as ApiEnvelope<T>) : null;
  } catch {
    // A gateway/proxy may return HTML; report the HTTP status cleanly below.
  }

  if (!response.ok || envelope?.success === false) {
    const fieldDetails = Array.isArray(envelope?.error?.details)
      ? envelope.error.details.map((item) => {
          if (!item || typeof item !== "object") return "";
          const detail = item as Record<string, unknown>;
          const path = typeof detail.path === "string" ? detail.path : "";
          const message = typeof detail.message === "string" ? detail.message : "";
          return path && message ? `${path}: ${message}` : message;
        }).filter(Boolean)
      : [];
    const requestRef = envelope?.requestId ? ` (request ${envelope.requestId})` : "";
    const message = envelope?.error?.message || envelope?.message || `Request failed with HTTP ${response.status}.`;
    throw new ApiRequestError(
      [message, ...fieldDetails].join("\n") + requestRef,
      response.status,
      envelope?.error,
      envelope?.requestId,
    );
  }

  if (!envelope || envelope.success !== true || !("data" in envelope)) {
    throw new ApiRequestError("The API returned an unexpected response format.", response.status);
  }

  return {
    data: envelope.data,
    meta: envelope.meta,
    message: envelope.message,
    requestId: envelope.requestId,
  };
}

export interface LoanProduct {
  id: string;
  productId: string;
  name: string;
  description?: string;
  minimumAmount: number;
  maximumAmount: number;
  minimumTenureMonths: number;
  maximumTenureMonths: number;
  isActive?: boolean;
}

export interface BorrowerProfile {
  id: string;
  userId: string;
  businessName: string;
  businessType: string;
  yearsOperating?: number | null;
  monthlyRevenue: number;
  monthlyBusinessExpenses: number;
  existingMonthlyEmi: number;
  estimatedMonthlyCashFlow: number;
  city?: string | null;
  state?: string | null;
  panMasked?: string | null;
  gstinMasked?: string | null;
  [key: string]: unknown;
}

export interface LoanRecord {
  id: string;
  loanNumber?: string;
  borrowerId?: string;
  product?: { id?: string; productId?: string; name?: string };
  requestedAmount: number;
  purpose: string;
  tenureMonths: number;
  applicationDate?: string;
  status: string;
  monthlyIncome?: number;
  existingMonthlyObligations?: number;
  assessmentStatus?: "COMPLETED" | "NEEDS_REVIEW" | "FAILED" | "PENDING";
  assessmentMessage?: string | null;
  cibil?: { score: number | null; source: string; verificationStatus: string };
  risk?: {
    defaultProbability: number;
    riskCategory: "LOW" | "MEDIUM" | "HIGH";
    recommendation?: { amount: number | null; manualReviewRequired: boolean; reason?: string };
    explanation?: { summary?: string; topFactors?: Array<Record<string, unknown>> };
  } | null;
  blockchain?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface LoanSubmissionInput {
  productId: string;
  requestedAmount: number;
  tenureMonths: number;
  purpose: string;
  cibilScore?: number;
}

export async function getLoanProducts(fetcher: AuthorizedFetch) {
  return apiRequest<LoanProduct[]>(fetcher, "/loan-products");
}

export async function getBorrowerProfile(fetcher: AuthorizedFetch) {
  return apiRequest<BorrowerProfile>(fetcher, "/borrower/profile");
}

export async function getBorrowerDashboard(fetcher: AuthorizedFetch) {
  return apiRequest<Record<string, unknown>>(fetcher, "/borrower/dashboard");
}

export async function submitLoanApplication(fetcher: AuthorizedFetch, input: LoanSubmissionInput) {
  const body: LoanSubmissionInput = {
    productId: input.productId,
    requestedAmount: Math.round(input.requestedAmount),
    tenureMonths: input.tenureMonths,
    purpose: input.purpose.trim(),
    ...(input.cibilScore !== undefined ? { cibilScore: input.cibilScore } : {}),
  };
  return apiRequest<LoanRecord>(fetcher, "/loans", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getLoans(fetcher: AuthorizedFetch, query: Record<string, string | number | undefined> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const queryString = params.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return apiRequest<LoanRecord[]>(fetcher, `/loans${suffix}`);
}

export async function getLoan(fetcher: AuthorizedFetch, loanId: string) {
  return apiRequest<LoanRecord>(fetcher, `/loans/${encodeURIComponent(loanId)}`);
}

export async function getLoanRisk(fetcher: AuthorizedFetch, loanId: string) {
  return apiRequest<Record<string, unknown>>(fetcher, `/loans/${encodeURIComponent(loanId)}/risk`);
}

export async function getLoanBlockchain(fetcher: AuthorizedFetch, loanId: string) {
  return apiRequest<Record<string, unknown>>(fetcher, `/loans/${encodeURIComponent(loanId)}/blockchain`);
}

export async function retryLoanBlockchain(fetcher: AuthorizedFetch, loanId: string) {
  return apiRequest<Record<string, unknown>>(fetcher, `/loans/${encodeURIComponent(loanId)}/blockchain/retry`, {
    method: "POST",
  });
}

export async function getLenderDashboard(fetcher: AuthorizedFetch) {
  return apiRequest<Record<string, unknown>>(fetcher, "/lender/dashboard");
}

export async function getLenderApplications(fetcher: AuthorizedFetch, query: Record<string, string | number | undefined> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const queryString = params.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return apiRequest<LoanRecord[]>(fetcher, `/lender/applications${suffix}`);
}

/** Re-runs the ML risk assessment for a loan whose automatic assessment failed (LENDER/ADMIN). */
export async function assessLoan(fetcher: AuthorizedFetch, loanId: string) {
  return apiRequest<Record<string, unknown>>(fetcher, `/loans/${encodeURIComponent(loanId)}/assess`, { method: "POST" });
}

/** Statuses the backend counts as pending (awaiting assessment or a lender decision). */
export const PENDING_LOAN_STATUSES = ["SUBMITTED", "ASSESSED", "PENDING_LENDER_DECISION"] as const;

export async function decideLoan(
  fetcher: AuthorizedFetch,
  loanId: string,
  input: { decision: "APPROVE" | "REJECT"; approvedAmount?: number; decisionNotes: string },
) {
  const body = input.decision === "APPROVE"
    ? { decision: input.decision, approvedAmount: input.approvedAmount, decisionNotes: input.decisionNotes }
    : { decision: input.decision, decisionNotes: input.decisionNotes };
  return apiRequest<Record<string, unknown>>(
    fetcher,
    `/lender/applications/${encodeURIComponent(loanId)}/decision`,
    { method: "PATCH", body: JSON.stringify(body) },
  );
}

export type BorrowerProfileUpdate = Partial<Pick<
  BorrowerProfile,
  | "businessName"
  | "businessType"
  | "yearsOperating"
  | "monthlyRevenue"
  | "monthlyBusinessExpenses"
  | "existingMonthlyEmi"
  | "city"
  | "state"
>> & {
  udyamRegistrationNumber?: string;
  addressLine1?: string;
  addressLine2?: string;
  postalCode?: string;
  pan?: string;
  gstin?: string;
};

/** Runtime allow-list for PUT /borrower/profile (unknown write fields are rejected by the API). */
export function buildBorrowerProfileUpdate(input: BorrowerProfileUpdate): Record<string, string | number> {
  const allowedStrings = [
    "businessName", "businessType", "udyamRegistrationNumber", "addressLine1",
    "addressLine2", "city", "state", "postalCode", "pan", "gstin",
  ] as const;
  const allowedNumbers = [
    "yearsOperating", "monthlyRevenue", "monthlyBusinessExpenses", "existingMonthlyEmi",
  ] as const;
  const payload: Record<string, string | number> = {};
  for (const key of allowedStrings) {
    const value = input[key];
    if (typeof value === "string" && value.trim()) {
      payload[key] = ["businessType", "pan", "gstin", "udyamRegistrationNumber"].includes(key)
        ? value.trim().toUpperCase()
        : value.trim();
    }
  }
  for (const key of allowedNumbers) {
    const value = input[key];
    if (typeof value === "number" && Number.isFinite(value)) payload[key] = value;
  }
  if (Object.keys(payload).length === 0) {
    throw new Error("Enter at least one borrower profile field to update.");
  }
  return payload;
}

export async function updateBorrowerProfile(fetcher: AuthorizedFetch, input: BorrowerProfileUpdate) {
  const payload = buildBorrowerProfileUpdate(input);
  return apiRequest<BorrowerProfile>(fetcher, "/borrower/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

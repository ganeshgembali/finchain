"use client";

export type UserRole = "BORROWER" | "LENDER" | "ADMIN" | "AUDITOR";

export interface AuthUser {
  id: string;
  email: string;
  mobile?: string | null;
  name: string;
  role: UserRole;
  status?: string;
  createdAt?: string;
}

export interface AuthSession {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
  profile?: Record<string, unknown>;
}

export type BorrowerBusinessType =
  | "PROPRIETORSHIP"
  | "PARTNERSHIP"
  | "PRIVATE_LIMITED"
  | "LLP"
  | "PUBLIC_LIMITED"
  | "OTHER";

/** Exact allow-listed POST /auth/register contract. Unknown UI-only fields
 * (OTP provider metadata, sandbox reference data, bank details, etc.) are
 * deliberately excluded before the request is sent. */
export interface RegistrationInput {
  email: string;
  password: string;
  name: string;
  role: "BORROWER" | "LENDER";
  mobile?: string;
  dateOfBirth?: string;
  consents?: {
    privacyNotice: boolean;
    identityVerification: boolean;
  };
  emailVerificationToken?: string;
  mobileVerificationToken?: string;
  // Borrower profile fields
  businessName?: string;
  businessType?: BorrowerBusinessType;
  monthlyRevenue?: number;
  monthlyBusinessExpenses?: number;
  existingMonthlyEmi?: number;
  yearsOperating?: number;
  pan?: string;
  gstin?: string;
  udyamRegistrationNumber?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  // Lender profile field
  institutionName?: string;
}

export type OtpChannel = "EMAIL" | "SMS";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  requestId?: string;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export class AuthApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  requestId?: string;

  constructor(
    message: string,
    options: {
      status: number;
      code?: string;
      details?: unknown;
      requestId?: string;
    },
  ) {
    super(message);
    this.name = "AuthApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.requestId = options.requestId;
  }
}

// Protected frontend API calls use the same-origin Next.js proxy. The proxy
// resolves the private backend address from API_INTERNAL_BASE_URL server-side.
export const API_BASE_URL = "/api/v1";

// Auth requests go through the same-origin Next.js proxy. The backend refresh
// token is HttpOnly, so the browser must retain and resend it on the frontend
// origin even when the API runs on another host/port.
const AUTH_PROXY_BASE_URL = "/api/v1/auth";

function normalizeRole(value: unknown): UserRole | null {
  if (typeof value !== "string") return null;
  const role = value.toUpperCase();
  if (
    role === "BORROWER" ||
    role === "LENDER" ||
    role === "ADMIN" ||
    role === "AUDITOR"
  ) {
    return role;
  }
  return null;
}

function normalizeUser(value: unknown): AuthUser {
  if (!value || typeof value !== "object") {
    throw new Error("The authentication response did not include a user.");
  }

  const raw = value as Record<string, unknown>;
  const role = normalizeRole(raw.role);

  if (
    typeof raw.id !== "string" ||
    typeof raw.email !== "string" ||
    typeof raw.name !== "string" ||
    !role
  ) {
    throw new Error("The authentication response contains an invalid user.");
  }

  return {
    id: raw.id,
    email: raw.email,
    mobile: typeof raw.mobile === "string" ? raw.mobile : raw.mobile === null ? null : undefined,
    name: raw.name,
    role,
    status: typeof raw.status === "string" ? raw.status : undefined,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : undefined,
  };
}

async function readEnvelope<T>(response: Response): Promise<T> {
  let payload: ApiEnvelope<T> | null = null;

  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    // Non-JSON responses are handled by the generic fallback below.
  }

  if (!response.ok || payload?.success === false) {
    throw new AuthApiError(
      payload?.error?.message ||
        payload?.message ||
        `The request failed (${response.status}).`,
      {
        status: response.status,
        code: payload?.error?.code,
        details: payload?.error?.details,
        requestId: payload?.requestId,
      },
    );
  }

  if (!payload || payload.success !== true || !("data" in payload)) {
    throw new AuthApiError("The server returned an unexpected response.", {
      status: response.status,
    });
  }

  return payload.data;
}

function normalizeSession(value: unknown): AuthSession {
  if (!value || typeof value !== "object") {
    throw new Error("The authentication response is incomplete.");
  }

  const raw = value as Record<string, unknown>;
  if (typeof raw.accessToken !== "string" || !raw.accessToken) {
    throw new Error("The server did not return an access token.");
  }

  return {
    accessToken: raw.accessToken,
    expiresIn: typeof raw.expiresIn === "number" ? raw.expiresIn : 900,
    user: normalizeUser(raw.user),
    profile: raw.profile && typeof raw.profile === "object" ? raw.profile as Record<string, unknown> : undefined,
  };
}

export async function loginRequest(email: string, password: string) {
  const response = await fetch(`${AUTH_PROXY_BASE_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });

  return normalizeSession(await readEnvelope<unknown>(response));
}

export function buildRegistrationPayload(input: RegistrationInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
    role: input.role,
  };

  const addString = (key: keyof RegistrationInput) => {
    const value = input[key];
    if (typeof value === "string" && value.trim()) {
      payload[key] = value.trim();
    }
  };

  if (input.mobile?.trim()) {
    const mobileDigits = input.mobile.replace(/\D/g, "");
    payload.mobile = mobileDigits.length === 12 && mobileDigits.startsWith("91")
      ? mobileDigits.slice(2)
      : mobileDigits;
  }
  addString("dateOfBirth");
  addString("emailVerificationToken");
  addString("mobileVerificationToken");

  if (input.consents) {
    payload.consents = {
      privacyNotice: Boolean(input.consents.privacyNotice),
      identityVerification: Boolean(input.consents.identityVerification),
    };
  }

  if (input.role === "BORROWER") {
    // Required borrower profile fields. Preserve zero values for expenses/EMI.
    addString("businessName");
    addString("businessType");
    for (const key of ["monthlyRevenue", "monthlyBusinessExpenses", "existingMonthlyEmi"] as const) {
      const value = input[key];
      if (typeof value === "number" && Number.isFinite(value)) payload[key] = Math.round(value);
    }

    for (const key of ["yearsOperating"] as const) {
      const value = input[key];
      if (typeof value === "number" && Number.isFinite(value)) payload[key] = value;
    }
    for (const key of ["pan", "gstin", "udyamRegistrationNumber", "addressLine1", "addressLine2", "city", "state", "postalCode"] as const) {
      addString(key);
    }
    if (typeof payload.pan === "string") payload.pan = payload.pan.toUpperCase();
    if (typeof payload.gstin === "string") payload.gstin = payload.gstin.toUpperCase();
    if (typeof payload.udyamRegistrationNumber === "string") payload.udyamRegistrationNumber = payload.udyamRegistrationNumber.toUpperCase();
    if (typeof payload.state === "string") payload.state = payload.state.trim();
  } else {
    addString("institutionName");
  }

  return payload;
}

export async function registerRequest(input: RegistrationInput) {
  const payload = buildRegistrationPayload(input);
  const response = await fetch(`${AUTH_PROXY_BASE_URL}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(payload),
  });

  return normalizeSession(await readEnvelope<unknown>(response));
}

function normalizeRefreshSession(value: unknown): Omit<AuthSession, "user"> & { user?: AuthUser } {
  if (!value || typeof value !== "object") {
    throw new Error("The refresh response is incomplete.");
  }
  const raw = value as Record<string, unknown>;
  if (typeof raw.accessToken !== "string" || !raw.accessToken) {
    throw new Error("The server did not return a refreshed access token.");
  }
  return {
    accessToken: raw.accessToken,
    expiresIn: typeof raw.expiresIn === "number" ? raw.expiresIn : 900,
    ...(raw.user ? { user: normalizeUser(raw.user) } : {}),
    profile: raw.profile && typeof raw.profile === "object" ? raw.profile as Record<string, unknown> : undefined,
  };
}

export async function refreshRequest() {
  const response = await fetch(`${AUTH_PROXY_BASE_URL}/refresh`, {
    method: "POST",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
  });

  return normalizeRefreshSession(await readEnvelope<unknown>(response));
}

export async function meRequest(accessToken: string) {
  const response = await fetch(`${AUTH_PROXY_BASE_URL}/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    credentials: "include",
    cache: "no-store",
  });

  const data = await readEnvelope<unknown>(response);
  if (data && typeof data === "object" && "user" in data) {
    return normalizeUser((data as Record<string, unknown>).user);
  }
  return normalizeUser(data);
}

export async function logoutRequest() {
  const response = await fetch(`${AUTH_PROXY_BASE_URL}/logout`, {
    method: "POST",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
  });

  await readEnvelope<unknown>(response);
}

export function getAuthErrorMessage(error: unknown): string {
  if (!(error instanceof AuthApiError)) {
    return error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";
  }

  switch (error.code) {
    case "INVALID_CREDENTIALS":
      return "Email or password is incorrect. Please check your details and try again.";
    case "EMAIL_TAKEN":
      return "An account with this email already exists. Please sign in or use another email.";
    case "ACCOUNT_DISABLED":
      return "This account is currently disabled. Please contact the UdyamFlow team.";
    case "VALIDATION_ERROR": {
      const details = Array.isArray(error.details)
        ? error.details
            .map((item) => {
              if (!item || typeof item !== "object") return "";
              const detail = item as Record<string, unknown>;
              const path = typeof detail.path === "string" ? detail.path : "";
              const message = typeof detail.message === "string" ? detail.message : "";
              return path && message ? `${path}: ${message}` : message;
            })
            .filter(Boolean)
        : [];
      return [error.message || "Please check the information you entered.", ...details].join("\n");
    }
    case "RATE_LIMITED":
      return "Too many attempts. Please wait a while before trying again.";
    case "UNTRUSTED_ORIGIN":
      return "The backend rejected this frontend origin. Check the backend CORS and trusted-origin configuration.";
    default:
      return error.message || "Authentication failed. Please try again.";
  }
}

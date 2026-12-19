import type { AuthSession, AuthUser, UserRole, RegistrationInput } from "./client";

/**
 * Local-only authentication to exercise UdyamFlow role dashboards before the
 * backend is available. Never enable this in a production deployment.
 */
export const DEMO_AUTH_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";

export const DEMO_SESSION_STORAGE_KEY = "udyamflow.demo.session";
const DEMO_ACCESS_TOKEN_PREFIX = "demo-only-";

export interface DemoAccount {
  role: UserRole;
  label: string;
  email: string;
  password: string;
  user: AuthUser;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "BORROWER",
    label: "Borrower",
    email: "borrower@udyamflow.demo",
    password: "Borrower@123",
    user: {
      id: "demo-borrower-001",
      name: "Demo Borrower",
      email: "borrower@udyamflow.demo",
      role: "BORROWER",
      status: "ACTIVE",
      createdAt: "2026-12-18T00:00:00.000Z",
    },
  },
  {
    role: "LENDER",
    label: "Lender",
    email: "lender@udyamflow.demo",
    password: "Lender@123",
    user: {
      id: "demo-lender-001",
      name: "Demo Lender",
      email: "lender@udyamflow.demo",
      role: "LENDER",
      status: "ACTIVE",
      createdAt: "2026-12-18T00:00:00.000Z",
    },
  },
  {
    role: "ADMIN",
    label: "Admin",
    email: "admin@udyamflow.demo",
    password: "Admin@123",
    user: {
      id: "demo-admin-001",
      name: "Demo Admin",
      email: "admin@udyamflow.demo",
      role: "ADMIN",
      status: "ACTIVE",
      createdAt: "2026-12-18T00:00:00.000Z",
    },
  },
  {
    role: "AUDITOR",
    label: "Auditor",
    email: "auditor@udyamflow.demo",
    password: "Auditor@123",
    user: {
      id: "demo-auditor-001",
      name: "Demo Auditor",
      email: "auditor@udyamflow.demo",
      role: "AUDITOR",
      status: "ACTIVE",
      createdAt: "2026-12-18T00:00:00.000Z",
    },
  },
];

function buildDemoSession(user: AuthUser): AuthSession {
  return {
    accessToken: `${DEMO_ACCESS_TOKEN_PREFIX}${user.id}`,
    expiresIn: 60 * 60 * 8,
    user,
  };
}

export function authenticateDemoUser(
  email: string,
  password: string,
): AuthSession | null {
  const normalizedEmail = email.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find(
    (candidate) => candidate.email === normalizedEmail && candidate.password === password,
  );

  return account ? buildDemoSession(account.user) : null;
}

export function createDemoRegistration(input: RegistrationInput): AuthSession {
  const user: AuthUser = {
    id: `demo-${input.role.toLowerCase()}-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: input.role,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  return buildDemoSession(user);
}

export function saveDemoSession(user: AuthUser): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(user));
}

export function readDemoSession(): AuthUser | null {
  if (typeof window === "undefined") return null;

  const stored = window.sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored) as Partial<AuthUser>;
    const validRoles: UserRole[] = ["BORROWER", "LENDER", "ADMIN", "AUDITOR"];

    if (
      typeof parsed.id !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.email !== "string" ||
      !parsed.role ||
      !validRoles.includes(parsed.role)
    ) {
      window.sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      return null;
    }

    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
      status: typeof parsed.status === "string" ? parsed.status : "ACTIVE",
      createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : undefined,
    };
  } catch {
    window.sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
    return null;
  }
}

export function clearDemoSession(): void {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
  }
}

export function isDemoAccessToken(token: string | null): boolean {
  return Boolean(token?.startsWith(DEMO_ACCESS_TOKEN_PREFIX));
}

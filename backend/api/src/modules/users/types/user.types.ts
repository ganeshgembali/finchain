export const ROLES = ['BORROWER', 'LENDER', 'ADMIN', 'AUDITOR'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'DISABLED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Roles that may be chosen during public self-registration. */
export const SELF_REGISTRATION_ROLES = ['BORROWER', 'LENDER'] as const satisfies readonly Role[];

/**
 * Consent flags as submitted with registration, with the time the backend recorded them.
 * They record what the user ticked; they are not legal proof of anything else.
 */
export interface UserConsents {
  privacyNotice: boolean;
  identityVerification: boolean;
  recordedAt: Date;
}

export interface User {
  id: string;
  email: string;
  /** Normalised 10-digit Indian mobile number, or null when not supplied. */
  mobile: string | null;
  name: string;
  passwordHash: string;
  role: Role;
  status: UserStatus;
  /** ISO date (YYYY-MM-DD) or null. */
  dateOfBirth: string | null;
  consents: UserConsents | null;
  failedLoginAttempts: number;
  lockUntil: Date | null;
  passwordChangedAt: Date;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  mobile: string | null;
  name: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
}

export interface NewUser {
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  mobile?: string | null;
  dateOfBirth?: string | null;
  consents?: UserConsents | null;
}

export interface UserRepository {
  /** Throws DuplicateKeyError('email' | 'mobile') when a unique field already exists. */
  create(data: NewUser): Promise<User>;
  findById(id: string): Promise<User | null>;
  findManyByIds(ids: string[]): Promise<User[]>;
  findByEmail(email: string): Promise<User | null>;
  /** Used only to undo a registration whose role profile could not be saved. */
  deleteById(id: string): Promise<void>;
  /** Increments the failure counter and locks the account when `maxAttempts` is reached. */
  recordFailedLogin(id: string, maxAttempts: number, lockMs: number): Promise<void>;
  recordSuccessfulLogin(id: string): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
}

export const toPublicUser = (u: User): PublicUser => ({
  id: u.id,
  email: u.email,
  mobile: u.mobile,
  name: u.name,
  role: u.role,
  status: u.status,
  createdAt: u.createdAt.toISOString(),
});

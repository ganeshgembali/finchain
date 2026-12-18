export const ROLES = ['BORROWER', 'LENDER', 'ADMIN', 'AUDITOR'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'DISABLED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Roles that may be chosen during public self-registration. */
export const SELF_REGISTRATION_ROLES = ['BORROWER', 'LENDER'] as const satisfies readonly Role[];

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  status: UserStatus;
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
}

export interface UserRepository {
  /** Throws DuplicateKeyError when the email already exists. */
  create(data: NewUser): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  /** Increments the failure counter and locks the account when `maxAttempts` is reached. */
  recordFailedLogin(id: string, maxAttempts: number, lockMs: number): Promise<void>;
  recordSuccessfulLogin(id: string): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
}

export const toPublicUser = (u: User): PublicUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  status: u.status,
  createdAt: u.createdAt.toISOString(),
});

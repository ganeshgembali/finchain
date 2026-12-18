import type { Role } from '../../users/types/user.types.js';

export const CREDENTIAL_TYPE = 'UdyamflowDemoIdentityCredential';
export const CREDENTIAL_VERSION = 1;

export type CredentialStatus = 'ACTIVE' | 'REVOKED';

/** Fields covered by the Ed25519 signature. Immutable once issued. */
export interface CredentialClaims {
  type: typeof CREDENTIAL_TYPE;
  version: typeof CREDENTIAL_VERSION;
  id: string;
  issuer: string;
  subject: string;
  subjectRole: Role;
  issuedAt: string;
  expiresAt: string;
  keyId: string;
}

export interface CredentialRecord {
  credentialId: string;
  subject: string;
  subjectRole: Role;
  issuer: string;
  issuedAt: Date;
  expiresAt: Date;
  keyId: string;
  signature: string;
  status: CredentialStatus;
  revokedAt: Date | null;
  revocationReason: string | null;
}

export type NewCredential = Omit<CredentialRecord, 'status' | 'revokedAt' | 'revocationReason'>;

export interface CredentialRepository {
  create(data: NewCredential): Promise<CredentialRecord>;
  findByCredentialId(credentialId: string): Promise<CredentialRecord | null>;
  findLatestBySubject(subject: string): Promise<CredentialRecord | null>;
  revoke(credentialId: string, reason: string): Promise<CredentialRecord | null>;
}

/** Credential as returned by the API: signed claims, signature and mutable status. */
export interface CredentialDocument extends CredentialClaims {
  status: CredentialStatus;
  signature: string;
}

export interface VerificationChecks {
  signature: boolean;
  keyKnown: boolean;
  notExpired: boolean;
  notRevoked: boolean;
  matchesIssuedRecord: boolean;
  subjectRoleCurrent: boolean;
}

export interface VerificationResult {
  valid: boolean;
  checks: VerificationChecks;
  credentialId: string | null;
  proof: {
    algorithm: 'Ed25519';
    keyId: string;
    publicKey: string;
    canonicalPayloadSha256: string;
    verifiedAt: string;
  } | null;
}

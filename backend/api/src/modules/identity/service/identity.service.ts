import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import { canonicalize } from '../../../shared/canonical.js';
import { sha256Hex } from '../../../shared/crypto.js';
import { AppError } from '../../../shared/errors.js';
import type { User, UserRepository } from '../../users/types/user.types.js';
import {
  CREDENTIAL_TYPE,
  CREDENTIAL_VERSION,
  type CredentialClaims,
  type CredentialDocument,
  type CredentialRecord,
  type CredentialRepository,
  type VerificationResult,
} from '../types/identity.types.js';
import type { Keyring } from './keyring.js';

export interface IdentityServiceDeps {
  credentials: CredentialRepository;
  users: UserRepository;
  keyring: Keyring;
  issuer: string;
  credentialTtlSeconds: number;
  logger: Logger;
}

const claimsOf = (r: CredentialRecord): CredentialClaims => ({
  type: CREDENTIAL_TYPE,
  version: CREDENTIAL_VERSION,
  id: r.credentialId,
  issuer: r.issuer,
  subject: r.subject,
  subjectRole: r.subjectRole,
  issuedAt: r.issuedAt.toISOString(),
  expiresAt: r.expiresAt.toISOString(),
  keyId: r.keyId,
});

export const toCredentialDocument = (r: CredentialRecord): CredentialDocument => ({
  ...claimsOf(r),
  status: r.status,
  signature: r.signature,
});

export function createIdentityService(deps: IdentityServiceDeps) {
  const { credentials, users, keyring, issuer, credentialTtlSeconds, logger } = deps;

  const payloadBytes = (claims: CredentialClaims) => Buffer.from(canonicalize(claims), 'utf8');

  /**
   * Verifies cryptographic and lifecycle properties of a credential. `record` is the
   * stored copy (if any); `presented` is what the verifier was given.
   */
  async function evaluate(
    presented: CredentialClaims & { signature: string },
    record: CredentialRecord | null,
  ): Promise<VerificationResult> {
    const { signature, ...claims } = presented;
    const data = payloadBytes(claims);
    const publicKey = keyring.publicKeyFor(claims.keyId);
    const keyKnown = publicKey !== null;
    const signatureOk = keyKnown && keyring.verify(claims.keyId, data, signature);
    const notExpired = Date.parse(claims.expiresAt) > Date.now();
    const notRevoked = record !== null && record.status === 'ACTIVE';
    const matchesIssuedRecord =
      record !== null &&
      canonicalize(claimsOf(record)) === canonicalize(claims) &&
      record.signature === signature;
    const user = await users.findById(claims.subject);
    const subjectRoleCurrent = !!user && user.role === claims.subjectRole && user.status === 'ACTIVE';

    const checks = {
      signature: signatureOk,
      keyKnown,
      notExpired,
      notRevoked,
      matchesIssuedRecord,
      subjectRoleCurrent,
    };
    return {
      valid: Object.values(checks).every(Boolean),
      checks,
      credentialId: claims.id,
      proof: publicKey
        ? {
            algorithm: 'Ed25519',
            keyId: claims.keyId,
            publicKey,
            canonicalPayloadSha256: sha256Hex(data),
            verifiedAt: new Date().toISOString(),
          }
        : null,
    };
  }

  return {
    async issueCredential(user: Pick<User, 'id' | 'role'>): Promise<CredentialDocument> {
      const issuedAt = new Date();
      issuedAt.setMilliseconds(0);
      const expiresAt = new Date(issuedAt.getTime() + credentialTtlSeconds * 1000);
      const claims: CredentialClaims = {
        type: CREDENTIAL_TYPE,
        version: CREDENTIAL_VERSION,
        id: randomUUID(),
        issuer,
        subject: user.id,
        subjectRole: user.role,
        issuedAt: issuedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        keyId: keyring.currentKeyId,
      };
      const signature = keyring.sign(payloadBytes(claims));
      const record = await credentials.create({
        credentialId: claims.id,
        subject: claims.subject,
        subjectRole: claims.subjectRole,
        issuer,
        issuedAt,
        expiresAt,
        keyId: claims.keyId,
        signature,
      });
      logger.info({ userId: user.id, credentialId: claims.id, keyId: claims.keyId }, 'Credential issued');
      return toCredentialDocument(record);
    },

    async getCredentialForSubject(subject: string): Promise<CredentialDocument> {
      const record = await credentials.findLatestBySubject(subject);
      if (!record) throw AppError.notFound('No identity credential found');
      return toCredentialDocument(record);
    },

    /** Summary of the caller's own identity credential, including live verification. */
    async getStatus(subject: string) {
      const record = await credentials.findLatestBySubject(subject);
      if (!record) {
        return { hasCredential: false, verified: false, status: null, credentialId: null, expiresAt: null };
      }
      const result = await evaluate({ ...claimsOf(record), signature: record.signature }, record);
      const expired = !result.checks.notExpired;
      return {
        hasCredential: true,
        verified: result.valid,
        status: record.status === 'REVOKED' ? 'REVOKED' : expired ? 'EXPIRED' : 'ACTIVE',
        credentialId: record.credentialId,
        expiresAt: record.expiresAt.toISOString(),
      };
    },

    /** Verifies a stored credential by id. */
    async verifyById(credentialId: string): Promise<VerificationResult> {
      const record = await credentials.findByCredentialId(credentialId);
      if (!record) throw AppError.notFound('Credential not found');
      return evaluate({ ...claimsOf(record), signature: record.signature }, record);
    },

    /** Verifies a credential document presented by a third party. */
    async verifyPresented(doc: CredentialClaims & { signature: string }): Promise<VerificationResult> {
      const record = await credentials.findByCredentialId(doc.id);
      return evaluate(doc, record);
    },

    async revokeCredential(credentialId: string, reason: string): Promise<CredentialDocument> {
      const record = await credentials.revoke(credentialId, reason);
      if (!record) throw AppError.notFound('Credential not found');
      logger.info({ credentialId }, 'Credential revoked');
      return toCredentialDocument(record);
    },
  };
}

export type IdentityService = ReturnType<typeof createIdentityService>;

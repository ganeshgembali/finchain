import { randomBytes } from 'node:crypto';
import { keccak256, solidityPackedKeccak256, toUtf8Bytes } from 'ethers';
import { canonicalize } from '../../shared/canonical.js';

/**
 * Commitments recorded on-chain.
 *
 * - loanReference: keccak256("udyamflow:loan:v1:" + loanId). Deterministic, so every retry targets
 *   the same on-chain slot. The loan id is an internal database id, not personal data.
 * - application/decision hash: keccak256(domain || salt || canonicalJSON(snapshot)), with a fresh
 *   32-byte random salt per commitment (separate salts for application and decision). The salt
 *   prevents guessing the snapshot from the public hash. Salts are stored in MongoDB only and
 *   never returned by the API.
 * - lenderIdentityHash: keccak256(domain || decisionSalt || lenderId). Salted, so a lender's
 *   decisions are not linkable on-chain, yet the backend can prove which account decided.
 */
export const APPLICATION_DOMAIN = 'udyamflow:application:v1';
export const DECISION_DOMAIN = 'udyamflow:decision:v1';
export const LENDER_DOMAIN = 'udyamflow:lender-identity:v1';

export const loanReferenceFor = (loanId: string): string => keccak256(toUtf8Bytes(`udyamflow:loan:v1:${loanId}`));

/** 32 cryptographically secure random bytes, 0x-hex. */
export const newSalt = (): string => `0x${randomBytes(32).toString('hex')}`;

export function commitment(domain: string, salt: string, snapshot: unknown): string {
  if (!/^0x[0-9a-fA-F]{64}$/.test(salt)) throw new Error('salt must be 32 bytes of hex');
  return solidityPackedKeccak256(['string', 'bytes32', 'string'], [domain, salt, canonicalize(snapshot)]);
}

export const lenderIdentityHash = (lenderId: string, decisionSalt: string): string =>
  solidityPackedKeccak256(['string', 'bytes32', 'string'], [LENDER_DOMAIN, decisionSalt, lenderId]);

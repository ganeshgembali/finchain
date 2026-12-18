import { randomBytes } from 'node:crypto';

// Crockford base32: no I, L, O, U, so numbers are easy to read aloud.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * Format `UF-YYYYMMDD-XXXXXXXX`: UTC application date plus 8 random base32 characters
 * (40 bits). Uniqueness is enforced by a unique index; callers retry on collision.
 */
export function generateLoanNumber(now: Date = new Date()): string {
  const date = now.toISOString().slice(0, 10).replaceAll('-', '');
  const bytes = randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) suffix += ALPHABET[(bytes[i] as number) & 31];
  return `UF-${date}-${suffix}`;
}

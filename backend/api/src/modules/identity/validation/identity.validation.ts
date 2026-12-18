import { z } from 'zod';
import { CREDENTIAL_TYPE, CREDENTIAL_VERSION } from '../types/identity.types.js';
import { ROLES } from '../../users/types/user.types.js';

const isoDate = z.iso.datetime({ message: 'must be an ISO 8601 UTC timestamp' });

const presentedCredential = z
  .object({
    type: z.literal(CREDENTIAL_TYPE),
    version: z.literal(CREDENTIAL_VERSION),
    id: z.uuid(),
    issuer: z.string().min(1).max(200),
    subject: z.string().regex(/^[a-f0-9]{24}$/i),
    subjectRole: z.enum(ROLES),
    issuedAt: isoDate,
    expiresAt: isoDate,
    keyId: z.string().min(1).max(64),
    signature: z.string().min(1).max(200),
    status: z.enum(['ACTIVE', 'REVOKED']).optional(),
  })
  .strict()
  .transform(({ status: _ignored, ...rest }) => rest);

/** Either a stored credential id, or a full credential document. Never both. */
export const verifyIdentityBody = z.union([
  z.object({ credentialId: z.uuid() }).strict(),
  z.object({ credential: presentedCredential }).strict(),
]);

export type VerifyIdentityBody = z.infer<typeof verifyIdentityBody>;

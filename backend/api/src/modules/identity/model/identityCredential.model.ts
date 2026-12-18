import { model, Schema } from 'mongoose';
import { ROLES } from '../../users/types/user.types.js';

const identityCredentialSchema = new Schema(
  {
    credentialId: { type: String, required: true, unique: true },
    subject: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subjectRole: { type: String, enum: ROLES, required: true },
    issuer: { type: String, required: true },
    issuedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    keyId: { type: String, required: true, index: true },
    signature: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'REVOKED'], default: 'ACTIVE', index: true },
    revokedAt: { type: Date, default: null },
    revocationReason: { type: String, default: null, maxlength: 500 },
  },
  { timestamps: true, collection: 'identityCredentials' },
);
identityCredentialSchema.index({ subject: 1, issuedAt: -1 });

export const IdentityCredentialModel = model('IdentityCredential', identityCredentialSchema);

import { model, Schema } from 'mongoose';

const refreshTokenSchema = new Schema(
  {
    jti: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true },
    // Documents are removed by MongoDB once expired.
    expiresAt: { type: Date, required: true, expires: 0 },
    revokedAt: { type: Date, default: null },
    replacedBy: { type: String, default: null },
  },
  { timestamps: true, collection: 'refreshTokens' },
);

export const RefreshTokenModel = model('RefreshToken', refreshTokenSchema);

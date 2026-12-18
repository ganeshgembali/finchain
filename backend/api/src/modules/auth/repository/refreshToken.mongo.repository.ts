import { RefreshTokenModel } from '../model/refreshToken.model.js';
import type {
  NewRefreshToken,
  RefreshTokenRecord,
  RefreshTokenRepository,
} from '../types/auth.types.js';

interface Row {
  jti: string;
  userId: { toString(): string };
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedBy?: string | null;
}

export class MongoRefreshTokenRepository implements RefreshTokenRepository {
  async create(data: NewRefreshToken): Promise<void> {
    await RefreshTokenModel.create(data);
  }

  async findByJti(jti: string): Promise<RefreshTokenRecord | null> {
    const r = await RefreshTokenModel.findOne({ jti: String(jti) }).lean<Row>();
    if (!r) return null;
    return {
      jti: r.jti,
      userId: r.userId.toString(),
      familyId: r.familyId,
      tokenHash: r.tokenHash,
      expiresAt: r.expiresAt,
      revokedAt: r.revokedAt ?? null,
      replacedBy: r.replacedBy ?? null,
    };
  }

  async revokeIfActive(jti: string, replacedBy: string | null): Promise<boolean> {
    const res = await RefreshTokenModel.updateOne(
      { jti: String(jti), revokedAt: null },
      { $set: { revokedAt: new Date(), replacedBy } },
    );
    return res.modifiedCount === 1;
  }

  async revokeFamily(familyId: string): Promise<void> {
    await RefreshTokenModel.updateMany(
      { familyId: String(familyId), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await RefreshTokenModel.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }
}

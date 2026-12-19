import { Types } from 'mongoose';
import { DuplicateKeyError, isMongoDuplicateKey } from '../../../shared/errors.js';
import { LenderProfileModel } from '../model/lenderProfile.model.js';
import type { LenderProfile, LenderProfileRepository } from '../types/lender.types.js';

interface Row {
  _id: { toString(): string };
  userId: { toString(): string };
  institutionName: string;
  createdAt: Date;
  updatedAt: Date;
}

const toProfile = (r: Row): LenderProfile => ({
  id: r._id.toString(),
  userId: r.userId.toString(),
  institutionName: r.institutionName,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

export class MongoLenderProfileRepository implements LenderProfileRepository {
  async create(userId: string, data: { institutionName: string }): Promise<LenderProfile> {
    try {
      const doc = await LenderProfileModel.create({ ...data, userId });
      return toProfile(doc.toObject() as unknown as Row);
    } catch (err) {
      if (isMongoDuplicateKey(err)) throw new DuplicateKeyError('userId');
      throw err;
    }
  }

  async findByUserId(userId: string): Promise<LenderProfile | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const r = await LenderProfileModel.findOne({ userId }).lean<Row>();
    return r ? toProfile(r) : null;
  }

  async deleteByUserId(userId: string): Promise<void> {
    if (Types.ObjectId.isValid(userId)) await LenderProfileModel.deleteOne({ userId });
  }
}

import { Types } from 'mongoose';
import { DuplicateKeyError, isMongoDuplicateKey } from '../../../shared/errors.js';
import { BorrowerProfileModel } from '../model/borrowerProfile.model.js';
import type {
  BorrowerBusinessDetails,
  BorrowerProfile,
  BorrowerProfileInput,
  BorrowerProfileRepository,
} from '../types/borrower.types.js';

type Row = Partial<BorrowerBusinessDetails> & {
  _id: { toString(): string };
  userId: { toString(): string };
  createdAt: Date;
  updatedAt: Date;
};

// Documents written before this schema existed may lack fields; they map to null.
const toProfile = (r: Row): BorrowerProfile => ({
  id: r._id.toString(),
  userId: r.userId.toString(),
  businessName: r.businessName ?? '',
  businessType: r.businessType ?? 'OTHER',
  yearsOperating: r.yearsOperating ?? null,
  monthlyRevenue: r.monthlyRevenue as number,
  monthlyBusinessExpenses: r.monthlyBusinessExpenses as number,
  existingMonthlyEmi: r.existingMonthlyEmi as number,
  pan: r.pan ?? null,
  gstin: r.gstin ?? null,
  udyamRegistrationNumber: r.udyamRegistrationNumber ?? null,
  addressLine1: r.addressLine1 ?? null,
  addressLine2: r.addressLine2 ?? null,
  city: r.city ?? null,
  state: r.state ?? null,
  postalCode: r.postalCode ?? null,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

export class MongoBorrowerProfileRepository implements BorrowerProfileRepository {
  async create(userId: string, data: BorrowerProfileInput): Promise<BorrowerProfile> {
    try {
      const doc = await BorrowerProfileModel.create({ ...data, userId });
      return toProfile(doc.toObject() as unknown as Row);
    } catch (err) {
      if (isMongoDuplicateKey(err)) throw new DuplicateKeyError('userId');
      throw err;
    }
  }

  async findByUserId(userId: string): Promise<BorrowerProfile | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const r = await BorrowerProfileModel.findOne({ userId }).lean<Row>();
    return r ? toProfile(r) : null;
  }

  async findManyByUserIds(userIds: string[]): Promise<BorrowerProfile[]> {
    const ids = userIds.filter((id) => Types.ObjectId.isValid(id));
    if (!ids.length) return [];
    const rows = await BorrowerProfileModel.find({ userId: { $in: ids } }).lean<Row[]>();
    return rows.map(toProfile);
  }

  async update(userId: string, patch: Partial<BorrowerBusinessDetails>): Promise<BorrowerProfile | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    const r = await BorrowerProfileModel.findOneAndUpdate(
      { userId },
      { $set: patch, $inc: { __v: 1 } },
      { returnDocument: 'after', runValidators: true },
    ).lean<Row>();
    return r ? toProfile(r) : null;
  }

  async deleteByUserId(userId: string): Promise<void> {
    if (Types.ObjectId.isValid(userId)) await BorrowerProfileModel.deleteOne({ userId });
  }
}

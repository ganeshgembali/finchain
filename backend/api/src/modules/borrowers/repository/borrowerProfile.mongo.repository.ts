import { isMongoDuplicateKey } from '../../../shared/errors.js';
import { BorrowerProfileModel } from '../model/borrowerProfile.model.js';
import type {
  BorrowerFinancials,
  BorrowerProfile,
  BorrowerProfileRepository,
} from '../types/borrower.types.js';

interface Row extends BorrowerFinancials {
  _id: { toString(): string };
  userId: { toString(): string };
  createdAt: Date;
  updatedAt: Date;
}

const toProfile = (r: Row): BorrowerProfile => ({
  id: r._id.toString(),
  userId: r.userId.toString(),
  monthlyIncome: r.monthlyIncome,
  existingMonthlyObligations: r.existingMonthlyObligations,
  repaymentHistoryScore: r.repaymentHistoryScore,
  incomeStability: r.incomeStability,
  cashFlowVariability: r.cashFlowVariability,
  employmentOrBusinessType: r.employmentOrBusinessType,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

export class MongoBorrowerProfileRepository implements BorrowerProfileRepository {
  async findByUserId(userId: string): Promise<BorrowerProfile | null> {
    const r = await BorrowerProfileModel.findOne({ userId }).lean<Row>();
    return r ? toProfile(r) : null;
  }

  async upsert(userId: string, data: BorrowerFinancials) {
    // Two concurrent first-time PUTs can both attempt the insert; the unique index
    // rejects one, and a single retry then takes the update path.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await BorrowerProfileModel.updateOne(
          { userId },
          { $set: data, $setOnInsert: { userId } },
          { upsert: true, runValidators: true, timestamps: true },
        );
        const row = await BorrowerProfileModel.findOne({ userId }).lean<Row>();
        if (!row) throw new Error('Profile missing after upsert');
        return { profile: toProfile(row), created: res.upsertedCount === 1 };
      } catch (err) {
        if (attempt === 0 && isMongoDuplicateKey(err)) continue;
        throw err;
      }
    }
    throw new Error('unreachable');
  }
}

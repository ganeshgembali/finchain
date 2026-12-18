import { DuplicateKeyError, isMongoDuplicateKey } from '../../../shared/errors.js';
import { skipFor, type PageRequest } from '../../../shared/pagination.js';
import { LoanProductModel } from '../model/loanProduct.model.js';
import type {
  LoanProduct,
  LoanProductFields,
  LoanProductPatch,
  LoanProductRepository,
  ProductStatus,
} from '../types/loanProduct.types.js';

interface Row extends LoanProductFields {
  _id: { toString(): string };
  createdAt: Date;
  updatedAt: Date;
}

const toProduct = (r: Row): LoanProduct => ({
  id: r._id.toString(),
  productId: r.productId,
  name: r.name,
  description: r.description ?? '',
  minimumAmount: r.minimumAmount,
  maximumAmount: r.maximumAmount,
  minimumTenureMonths: r.minimumTenureMonths,
  maximumTenureMonths: r.maximumTenureMonths,
  interestRate: r.interestRate,
  status: r.status,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

export class MongoLoanProductRepository implements LoanProductRepository {
  async create(data: LoanProductFields): Promise<LoanProduct> {
    try {
      const doc = await LoanProductModel.create(data);
      return toProduct(doc.toObject() as unknown as Row);
    } catch (err) {
      if (isMongoDuplicateKey(err)) throw new DuplicateKeyError('productId');
      throw err;
    }
  }

  async findByProductId(productId: string): Promise<LoanProduct | null> {
    const r = await LoanProductModel.findOne({ productId: String(productId).toUpperCase() }).lean<Row>();
    return r ? toProduct(r) : null;
  }

  async findManyByIds(ids: string[]): Promise<LoanProduct[]> {
    if (ids.length === 0) return [];
    const rows = await LoanProductModel.find({ _id: { $in: ids } }).lean<Row[]>();
    return rows.map(toProduct);
  }

  async list(filter: { status?: ProductStatus }, page: PageRequest) {
    const query = filter.status ? { status: filter.status } : {};
    const [rows, total] = await Promise.all([
      LoanProductModel.find(query)
        .sort({ productId: 1 })
        .skip(skipFor(page))
        .limit(page.limit)
        .lean<Row[]>(),
      LoanProductModel.countDocuments(query),
    ]);
    return { items: rows.map(toProduct), total };
  }

  async update(productId: string, patch: LoanProductPatch): Promise<LoanProduct | null> {
    const r = await LoanProductModel.findOneAndUpdate(
      { productId: String(productId).toUpperCase() },
      { $set: patch },
      { returnDocument: 'after', runValidators: true },
    ).lean<Row>();
    return r ? toProduct(r) : null;
  }
}

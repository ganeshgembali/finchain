import { Types, type QueryFilter } from 'mongoose';
import { DuplicateKeyError, isMongoDuplicateKey } from '../../../shared/errors.js';
import { skipFor, type PageRequest } from '../../../shared/pagination.js';
import { LoanApplicationModel } from '../model/loanApplication.model.js';
import {
  LENDER_OPEN_STATUSES,
  type LoanApplication,
  type LoanFilter,
  type LoanRepository,
  type LoanSort,
  type LoanStatus,
  type LoanSummary,
  type NewLoanApplication,
  type TransitionExtras,
} from '../types/loan.types.js';

interface Row {
  _id: Types.ObjectId;
  loanNumber: string;
  borrowerId: Types.ObjectId;
  loanProductId: Types.ObjectId;
  requestedAmount: number;
  purpose: string;
  tenureMonths: number;
  applicationDate: Date;
  status: LoanStatus;
  monthlyIncome: number;
  existingMonthlyObligations: number;
  repaymentHistoryScore: number;
  incomeStability: number;
  cashFlowVariability: number;
  riskAssessmentId?: Types.ObjectId | null;
  assignedLenderId?: Types.ObjectId | null;
  decisionId?: Types.ObjectId | null;
  __v?: number;
  createdAt: Date;
  updatedAt: Date;
}

const idOrNull = (v?: Types.ObjectId | null) => (v ? v.toString() : null);

export const toLoan = (r: Row): LoanApplication => ({
  id: r._id.toString(),
  loanNumber: r.loanNumber,
  borrowerId: r.borrowerId.toString(),
  loanProductId: r.loanProductId.toString(),
  requestedAmount: r.requestedAmount,
  purpose: r.purpose,
  tenureMonths: r.tenureMonths,
  applicationDate: r.applicationDate,
  status: r.status,
  monthlyIncome: r.monthlyIncome,
  existingMonthlyObligations: r.existingMonthlyObligations,
  repaymentHistoryScore: r.repaymentHistoryScore,
  incomeStability: r.incomeStability,
  cashFlowVariability: r.cashFlowVariability,
  riskAssessmentId: idOrNull(r.riskAssessmentId),
  assignedLenderId: idOrNull(r.assignedLenderId),
  decisionId: idOrNull(r.decisionId),
  version: r.__v ?? 0,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const oid = (id: string) => new Types.ObjectId(id);

/**
 * Translates a validated LoanFilter into a Mongo query. ObjectIds are cast explicitly
 * so the same query works in aggregation pipelines, which do not auto-cast.
 */
export function buildLoanQuery(f: LoanFilter): QueryFilter<Row> {
  const and: QueryFilter<Row>[] = [];
  if (f.borrowerId) and.push({ borrowerId: oid(f.borrowerId) });
  if (f.loanProductId) and.push({ loanProductId: oid(f.loanProductId) });
  if (f.statuses?.length) and.push({ status: { $in: f.statuses } });
  if (f.from || f.to) {
    and.push({
      applicationDate: { ...(f.from ? { $gte: f.from } : {}), ...(f.to ? { $lte: f.to } : {}) },
    });
  }
  if (f.lenderScope) {
    and.push({
      $or: [
        { assignedLenderId: oid(f.lenderScope) },
        { assignedLenderId: null, status: { $in: [...LENDER_OPEN_STATUSES] } },
      ],
    });
  }
  return and.length ? { $and: and } : {};
}

export class MongoLoanRepository implements LoanRepository {
  async create(data: NewLoanApplication): Promise<LoanApplication> {
    try {
      const doc = await LoanApplicationModel.create(data);
      return toLoan(doc.toObject() as unknown as Row);
    } catch (err) {
      if (isMongoDuplicateKey(err)) throw new DuplicateKeyError('loanNumber');
      throw err;
    }
  }

  async findById(id: string): Promise<LoanApplication | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const r = await LoanApplicationModel.findById(id).lean<Row>();
    return r ? toLoan(r) : null;
  }

  async list(filter: LoanFilter, sort: LoanSort, page: PageRequest) {
    const query = buildLoanQuery(filter);
    const dir = sort.order === 'asc' ? 1 : -1;
    // `_id` as a tiebreaker keeps pagination stable when sort values repeat.
    const [rows, total] = await Promise.all([
      LoanApplicationModel.find(query)
        .sort({ [sort.field]: dir, _id: dir })
        .skip(skipFor(page))
        .limit(page.limit)
        .lean<Row[]>(),
      LoanApplicationModel.countDocuments(query),
    ]);
    return { items: rows.map(toLoan), total };
  }

  async summarize(filter: LoanFilter): Promise<LoanSummary> {
    const groups = await LoanApplicationModel.aggregate<{
      _id: LoanStatus;
      count: number;
      requestedAmount: number;
    }>([
      { $match: buildLoanQuery(filter) },
      { $group: { _id: '$status', count: { $sum: 1 }, requestedAmount: { $sum: '$requestedAmount' } } },
    ]);
    const summary: LoanSummary = { total: 0, totalRequestedAmount: 0, byStatus: {} };
    for (const g of groups) {
      summary.byStatus[g._id] = { count: g.count, requestedAmount: g.requestedAmount };
      summary.total += g.count;
      summary.totalRequestedAmount += g.requestedAmount;
    }
    return summary;
  }

  async transition(
    id: string,
    from: LoanStatus,
    to: LoanStatus,
    extras: TransitionExtras = {},
    expectedVersion?: number,
  ): Promise<LoanApplication | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const filter: QueryFilter<Row> = { _id: oid(id), status: from };
    if (expectedVersion !== undefined) filter.__v = expectedVersion;
    const set: Record<string, unknown> = { status: to, updatedAt: new Date() };
    for (const [k, v] of Object.entries(extras)) if (v) set[k] = oid(v);
    const r = await LoanApplicationModel.findOneAndUpdate(
      filter,
      { $set: set, $inc: { __v: 1 } },
      { returnDocument: 'after', runValidators: true },
    ).lean<Row>();
    return r ? toLoan(r) : null;
  }

  async updateIfVersion(id: string, expectedVersion: number, patch: { purpose?: string }) {
    if (!Types.ObjectId.isValid(id)) return null;
    const r = await LoanApplicationModel.findOneAndUpdate(
      { _id: oid(id), __v: expectedVersion },
      { $set: { ...patch, updatedAt: new Date() }, $inc: { __v: 1 } },
      { returnDocument: 'after', runValidators: true },
    ).lean<Row>();
    return r ? toLoan(r) : null;
  }
}

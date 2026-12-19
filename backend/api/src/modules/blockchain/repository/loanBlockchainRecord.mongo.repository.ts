import { Types } from 'mongoose';
import { isMongoDuplicateKey } from '../../../shared/errors.js';
import { LoanBlockchainRecordModel } from '../model/loanBlockchainRecord.model.js';
import type {
  ChainOperation,
  DecisionOperation,
  LoanBlockchainRecord,
  LoanBlockchainRepository,
  Section,
  SectionValue,
} from '../types/blockchain.types.js';

interface Row extends Omit<LoanBlockchainRecord, 'id' | 'loanId'> {
  _id: Types.ObjectId;
  loanId: Types.ObjectId;
}

const toOp = <T extends ChainOperation>(o: T | null | undefined): T | null =>
  o
    ? ({
        ...o,
        transactionHash: o.transactionHash ?? null,
        blockNumber: o.blockNumber ?? null,
        confirmedAt: o.confirmedAt ?? null,
        error: o.error ? { code: o.error.code, message: o.error.message } : null,
      } as T)
    : null;

const toRecord = (r: Row): LoanBlockchainRecord => ({
  id: r._id.toString(),
  loanId: r.loanId.toString(),
  loanReference: r.loanReference,
  chainId: r.chainId,
  contractAddress: r.contractAddress,
  application: toOp<ChainOperation>(r.application),
  decision: toOp<DecisionOperation>(r.decision),
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const oid = (id: string) => new Types.ObjectId(id);

export class MongoLoanBlockchainRepository implements LoanBlockchainRepository {
  async findByLoanId(loanId: string) {
    if (!Types.ObjectId.isValid(loanId)) return null;
    const r = await LoanBlockchainRecordModel.findOne({ loanId: oid(loanId) }).lean<Row>();
    return r ? toRecord(r) : null;
  }

  async findManyByLoanIds(loanIds: string[]) {
    const ids = loanIds.filter((i) => Types.ObjectId.isValid(i)).map(oid);
    const rows = ids.length ? await LoanBlockchainRecordModel.find({ loanId: { $in: ids } }).lean<Row[]>() : [];
    return new Map(rows.map((r) => [r.loanId.toString(), toRecord(r)]));
  }

  async ensure(loanId: string, base: Pick<LoanBlockchainRecord, 'loanReference' | 'chainId' | 'contractAddress'>) {
    try {
      const r = await LoanBlockchainRecordModel.findOneAndUpdate(
        { loanId: oid(loanId) },
        { $setOnInsert: { loanId: oid(loanId), ...base, application: null, decision: null } },
        { upsert: true, returnDocument: 'after', runValidators: true },
      ).lean<Row>();
      return toRecord(r!);
    } catch (err) {
      // Two concurrent upserts: the loser hits the unique index; the record now exists.
      if (!isMongoDuplicateKey(err)) throw err;
      return (await this.findByLoanId(loanId))!;
    }
  }

  async claim<S extends Section>(loanId: string, section: S, expectedOperationId: string | null, value: SectionValue<S>) {
    const filter =
      expectedOperationId === null
        ? { loanId: oid(loanId), [section]: null }
        : { loanId: oid(loanId), [`${section}.operationId`]: expectedOperationId };
    const r = await LoanBlockchainRecordModel.findOneAndUpdate(
      filter,
      { $set: { [section]: value } },
      { returnDocument: 'after', runValidators: true },
    ).lean<Row>();
    return r ? toRecord(r) : null;
  }

  async update<S extends Section>(loanId: string, section: S, operationId: string, patch: Partial<SectionValue<S>>) {
    const set: Record<string, unknown> = { [`${section}.updatedAt`]: new Date() };
    for (const [k, v] of Object.entries(patch)) if (v !== undefined) set[`${section}.${k}`] = v;
    const r = await LoanBlockchainRecordModel.findOneAndUpdate(
      { loanId: oid(loanId), [`${section}.operationId`]: operationId },
      { $set: set },
      { returnDocument: 'after', runValidators: true },
    ).lean<Row>();
    return r ? toRecord(r) : null;
  }
}

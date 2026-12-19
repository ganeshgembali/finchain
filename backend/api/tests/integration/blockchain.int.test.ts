import { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoLoanBlockchainRepository } from '../../src/modules/blockchain/repository/loanBlockchainRecord.mongo.repository.js';
import type { ChainOperation } from '../../src/modules/blockchain/types/blockchain.types.js';
import { buildAllIndexes, connectTestDatabase, disconnectTestDatabase, hasTestDatabase } from './mongo.js';

// FerretDB's SQLite handler does not serialize concurrent findAndModify/update calls on one
// document, so atomicity can only be verified on real MongoDB (same rule as mongo.int.test.ts).
const atomicityVerifiable = process.env.MONGODB_TEST_COMPAT !== 'ferretdb';

// Real MongoDB. Skipped when MONGODB_TEST_URI is not configured.
describe.skipIf(!hasTestDatabase)('loan blockchain record repository (real MongoDB)', () => {
  const repo = new MongoLoanBlockchainRepository();
  beforeAll(async () => {
    await connectTestDatabase();
    await buildAllIndexes();
  });
  afterAll(disconnectTestDatabase);

  const h = (c: string) => `0x${c.repeat(64)}`;
  const base = { loanReference: h('a'), chainId: 31337, contractAddress: '0x5FbDB2315678afecb367f032d93F642f64180aa3' };
  const op = (operationId: string): ChainOperation => ({
    status: 'PENDING',
    operationId,
    hash: h('b'),
    salt: h('c'),
    snapshot: { schema: 'udyamflow.application.v1', nested: { riskScore: 0.1234, none: null }, amount: '10000000' },
    amountPaise: '10000000',
    transactionHash: null,
    blockNumber: null,
    confirmedAt: null,
    error: null,
    attempts: 1,
    updatedAt: new Date(),
  });

  it('ensure() is idempotent, also under concurrency', async () => {
    const loanId = new Types.ObjectId().toHexString();
    const all = await Promise.all([1, 2, 3, 4].map(() => repo.ensure(loanId, base)));
    expect(new Set(all.map((r) => r.id)).size).toBe(1);
    expect(all[0]).toMatchObject({ loanId, ...base, application: null, decision: null });
  });

  it.skipIf(!atomicityVerifiable)('claim() is compare-and-set on operationId; only one concurrent claimant wins', async () => {
    const loanId = new Types.ObjectId().toHexString();
    await repo.ensure(loanId, base);
    const results = await Promise.all(['x1', 'x2', 'x3'].map((id) => repo.claim(loanId, 'application', null, op(id))));
    expect(results.filter(Boolean)).toHaveLength(1);
    const winner = results.find(Boolean)!.application!.operationId;
    expect(await repo.claim(loanId, 'application', 'wrong', op('y'))).toBeNull();
    const next = await repo.claim(loanId, 'application', winner, op('y'));
    expect(next?.application?.operationId).toBe('y');
  });

  it('update() only applies to the current attempt and round-trips the snapshot exactly', async () => {
    const loanId = new Types.ObjectId().toHexString();
    await repo.ensure(loanId, base);
    await repo.claim(loanId, 'application', null, op('op1'));
    expect(await repo.update(loanId, 'application', 'stale', { status: 'FAILED' })).toBeNull();
    const done = await repo.update(loanId, 'application', 'op1', {
      status: 'CONFIRMED',
      transactionHash: h('d'),
      blockNumber: 7,
      confirmedAt: new Date(),
    });
    expect(done?.application).toMatchObject({ status: 'CONFIRMED', transactionHash: h('d'), blockNumber: 7, error: null });
    const found = await repo.findByLoanId(loanId);
    expect(found?.application?.snapshot).toEqual(op('op1').snapshot);
    expect((await repo.findManyByLoanIds([loanId, new Types.ObjectId().toHexString()])).size).toBe(1);
  });

  it('stores the decision section separately with its own status', async () => {
    const loanId = new Types.ObjectId().toHexString();
    await repo.ensure(loanId, base);
    await repo.claim(loanId, 'decision', null, { ...op('d1'), decision: 1, lenderIdentityHash: h('e'), amountPaise: '7500000' });
    await repo.update(loanId, 'decision', 'd1', { status: 'FAILED', error: { code: 'RPC_UNAVAILABLE', message: 'down' } });
    const r = await repo.findByLoanId(loanId);
    expect(r?.application).toBeNull();
    expect(r?.decision).toMatchObject({ status: 'FAILED', decision: 1, error: { code: 'RPC_UNAVAILABLE' } });
  });
});

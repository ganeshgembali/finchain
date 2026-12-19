import request from 'supertest';
import { pino } from 'pino';
import { createContainer } from '../src/container.js';
import { describe, expect, it } from 'vitest';
import { paiseToRupees, rupeesToPaise } from '../src/integrations/blockchain/blockchain.amounts.js';
import { toBlockchainError } from '../src/integrations/blockchain/blockchain.client.js';
import {
  APPLICATION_DOMAIN,
  DECISION_DOMAIN,
  commitment,
  lenderIdentityHash,
  loanReferenceFor,
  newSalt,
} from '../src/integrations/blockchain/blockchain.hash.js';
import { ConfigError } from '../src/config/env.js';
import { AppError } from '../src/shared/errors.js';
import { fakeMlClient } from './fakeMl.js';
import { createUser, testApp, testConfig, validProduct, type TestApp, type TestUser } from './helpers.js';
import { blockchainEnv, FakeBlockchain } from './support/fakeBlockchain.js';

const loanBody = { productId: 'TEST-LOAN', requestedAmount: 100000, purpose: 'Working capital', tenureMonths: 12, cibilScore: 742 };
const approve = (amount: number) => ({ decision: 'APPROVE', approvedAmount: amount, decisionNotes: 'Approved at a reduced amount' });
const reject = { decision: 'REJECT', decisionNotes: 'Cash flow too thin for this tenure' };

async function world(opts: { enabled?: boolean; chain?: FakeBlockchain; ml?: ReturnType<typeof fakeMlClient> } = {}) {
  const chain = opts.chain ?? new FakeBlockchain();
  const enabled = opts.enabled ?? true;
  const app = testApp({
    mlClient: opts.ml ?? fakeMlClient(),
    ...(enabled ? { env: blockchainEnv } : {}),
    blockchainGateway: chain,
  });
  const admin = await createUser(app, 'ADMIN');
  const borrower = await createUser(app, 'BORROWER', { pan: 'ABCDE1234F', mobile: '9876543210' });
  const lender = await createUser(app, 'LENDER');
  await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
  return { app, chain, admin, borrower, lender };
}

const submit = (app: TestApp, u: TestUser, body: object = loanBody) => request(app).post('/api/v1/loans').set(u.auth).send(body);
const decide = (app: TestApp, u: TestUser, id: string, body: object) =>
  request(app).patch(`/api/v1/lender/applications/${id}/decision`).set(u.auth).send(body);
const status = (app: TestApp, u: TestUser, id: string) => request(app).get(`/api/v1/loans/${id}/blockchain`).set(u.auth);
const retry = (app: TestApp, u: TestUser, id: string) => request(app).post(`/api/v1/loans/${id}/blockchain/retry`).set(u.auth);
const record = (app: TestApp, id: string) => app.repositories.loanBlockchainRecords.rows.get(id)!;

// ---------------------------------------------------------------- pure helpers

describe('blockchain amounts and hashes', () => {
  it('converts rupees to paise with BigInt and back, rejecting fractions and negatives', () => {
    expect(rupeesToPaise(100000)).toBe(10_000_000n);
    expect(rupeesToPaise(0)).toBe(0n);
    expect(paiseToRupees(7_500_000n)).toBe(75000);
    expect(() => rupeesToPaise(1.5)).toThrow(RangeError);
    expect(() => rupeesToPaise(-1)).toThrow(RangeError);
    expect(() => paiseToRupees(150n)).toThrow(RangeError);
  });

  it('derives a deterministic loanReference and salted commitments independent of key order', () => {
    expect(loanReferenceFor('abc')).toBe(loanReferenceFor('abc'));
    expect(loanReferenceFor('abc')).not.toBe(loanReferenceFor('abd'));
    const salt = newSalt();
    expect(salt).toMatch(/^0x[0-9a-f]{64}$/);
    expect(commitment(APPLICATION_DOMAIN, salt, { a: 1, b: 'x' })).toBe(commitment(APPLICATION_DOMAIN, salt, { b: 'x', a: 1 }));
    expect(commitment(APPLICATION_DOMAIN, salt, { a: 1 })).not.toBe(commitment(APPLICATION_DOMAIN, newSalt(), { a: 1 }));
    expect(commitment(APPLICATION_DOMAIN, salt, { a: 1 })).not.toBe(commitment(DECISION_DOMAIN, salt, { a: 1 }));
    expect(() => commitment(APPLICATION_DOMAIN, '0x1234', {})).toThrow();
    expect(lenderIdentityHash('lender-1', salt)).not.toBe(lenderIdentityHash('lender-1', newSalt()));
  });

  it('maps RPC errors to safe codes without leaking the RPC URL', () => {
    const e = toBlockchainError(new Error('connect ECONNREFUSED https://user:key@rpc.example.com/v3/secret'));
    expect(e.code).toBe('RPC_UNAVAILABLE');
    const other = toBlockchainError(new Error('weird failure at https://rpc.example.com/v3/secret-key'));
    expect(other.message).not.toContain('secret');
  });
});

describe('blockchain env validation', () => {
  it('requires RPC URL, chain id, contract address and relayer key when enabled', () => {
    expect(() => testConfig({ BLOCKCHAIN_ENABLED: 'true' })).toThrow(ConfigError);
    try {
      testConfig({ BLOCKCHAIN_ENABLED: 'true' });
    } catch (err) {
      for (const key of ['BLOCKCHAIN_RPC_URL', 'BLOCKCHAIN_CHAIN_ID', 'BLOCKCHAIN_CONTRACT_ADDRESS', 'BLOCKCHAIN_RELAYER_PRIVATE_KEY']) {
        expect((err as Error).message).toContain(key);
      }
    }
    expect(() => testConfig({ ...blockchainEnv, BLOCKCHAIN_RELAYER_PRIVATE_KEY: '0x1234' })).toThrow(ConfigError);
    expect(testConfig(blockchainEnv).BLOCKCHAIN_ENABLED).toBe(true);
    expect(testConfig().BLOCKCHAIN_ENABLED).toBe(false);
  });
});

// ---------------------------------------------------------------- disabled mode

describe('BLOCKCHAIN_ENABLED=false', () => {
  it('keeps the lending flow unchanged, reports DISABLED and makes no blockchain calls', async () => {
    const { app, chain, borrower, lender } = await world({ enabled: false });
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PENDING_LENDER_DECISION');
    expect(res.body.data.blockchain.application.status).toBe('DISABLED');

    const list = await request(app).get('/api/v1/lender/applications').set(lender.auth);
    expect(list.body.data[0].blockchain).toMatchObject({ enabled: false, application: { status: 'DISABLED' }, decision: null });

    const d = await decide(app, lender, res.body.data.id, approve(80000));
    expect(d.status).toBe(200);
    expect(d.body.data).toMatchObject({ status: 'APPROVED', approvedAmount: 80000 });
    expect(d.body.data.blockchain.decision.status).toBe('DISABLED');

    const s = await status(app, borrower, res.body.data.id);
    expect(s.status).toBe(200);
    expect(s.body.data.verification.application.status).toBe('DISABLED');
    const r = await retry(app, borrower, res.body.data.id);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('BLOCKCHAIN_DISABLED');

    expect(chain.calls).toBe(0);
    expect(app.repositories.loanBlockchainRecords.rows.size).toBe(0);
  });
});

// ---------------------------------------------------------------- anchoring

describe('application anchoring', () => {
  it('anchors once after a successful assessment, with paise amount and confirmed metadata', async () => {
    const { app, chain, borrower } = await world();
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    const id = res.body.data.id;
    const bc = res.body.data.blockchain;
    expect(bc).toMatchObject({
      enabled: true,
      chainId: 31337,
      contractAddress: chain.contractAddress,
      loanReference: loanReferenceFor(id),
      application: { status: 'CONFIRMED', requestedAmountPaise: '10000000', attempts: 1, error: null },
      decision: null,
    });
    expect(bc.application.transactionHash).toMatch(/^0x[0-9a-f]{64}$/);
    expect(bc.application.blockNumber).toBeGreaterThan(0);
    expect(bc.application.confirmedAt).toEqual(expect.any(String));

    const onChain = chain.applications.get(loanReferenceFor(id))!;
    expect(onChain.requestedAmount).toBe(10_000_000n);
    expect(onChain.applicationHash).toBe(bc.application.applicationHash);
    expect(chain.sent.register).toBe(1);
  });

  it('commits to the documented snapshot: the stored salt reproduces the on-chain hash; no personal data', async () => {
    const { app, chain, borrower } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    const op = record(app, id).application!;
    expect(commitment(APPLICATION_DOMAIN, op.salt, op.snapshot)).toBe(chain.applications.get(loanReferenceFor(id))!.applicationHash);
    expect(op.snapshot).toMatchObject({
      schema: 'udyamflow.application.v1',
      loanReference: loanReferenceFor(id),
      requestedAmountPaise: '10000000',
      tenureMonths: 12,
      purpose: 'Working capital',
      cibil: { score: 742, source: 'BORROWER_PROVIDED', verificationStatus: 'UNVERIFIED' },
      assessment: { status: 'COMPLETED', riskBand: 'MEDIUM', modelName: 'logistic_regression', modelVersion: 'test-model-1' },
    });
    expect(op.snapshot.assessment).toHaveProperty('riskScore', expect.any(Number));
    expect(op.snapshot.assessment).toHaveProperty('recommendedAmountPaise');
    const text = JSON.stringify(op.snapshot);
    for (const pii of ['ABCDE1234F', '9876543210', 'example.test', borrower.id, 'Aarav Traders', 'Vijayawada']) {
      expect(text).not.toContain(pii);
    }
  });

  it('never returns salts or snapshots in any API response', async () => {
    const { app, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    const d = await decide(app, lender, id, approve(90000));
    const rec = record(app, id);
    const bodies = [
      d.body,
      (await status(app, borrower, id)).body,
      (await request(app).get('/api/v1/lender/applications').set(lender.auth)).body,
      (await request(app).get(`/api/v1/loans/${id}`).set(borrower.auth)).body,
      (await retry(app, lender, id)).body,
    ].map((b) => JSON.stringify(b));
    for (const b of bodies) {
      expect(b).not.toContain(rec.application!.salt.slice(2));
      expect(b).not.toContain(rec.decision!.salt.slice(2));
      expect(b).not.toContain('"salt"');
      expect(b).not.toContain('"snapshot"');
    }
  });

  it('does not anchor again on reads (loan, list, risk, dashboards, blockchain status)', async () => {
    const { app, chain, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    for (let i = 0; i < 2; i++) {
      await request(app).get(`/api/v1/loans/${id}`).set(borrower.auth);
      await request(app).get('/api/v1/loans').set(borrower.auth);
      await request(app).get(`/api/v1/loans/${id}/risk`).set(lender.auth);
      await request(app).get('/api/v1/lender/applications').set(lender.auth);
      await request(app).get('/api/v1/lender/dashboard').set(lender.auth);
      await request(app).get('/api/v1/borrower/dashboard').set(borrower.auth);
      await status(app, lender, id);
    }
    expect(chain.sent.register).toBe(1);
    expect(record(app, id).application!.attempts).toBe(1);
  });

  it('anchors concurrent requests for the same loan only once', async () => {
    const { app, chain, borrower } = await world({ ml: fakeMlClient(() => { throw new AppError(503, 'ML_UNAVAILABLE', 'down'); }) });
    const id = (await submit(app, borrower)).body.data.id;
    // Force the loan into the decision-ready state without the normal hook, then race the service.
    const loan = app.repositories.loans.rows.get(id)!;
    Object.assign(loan, { status: 'PENDING_LENDER_DECISION', assessmentStatus: 'NEEDS_REVIEW' });
    const container = createContainer({
      config: app.config,
      logger: pino({ level: 'silent' }),
      repositories: app.repositories,
      blockchainGateway: chain,
    });
    await Promise.all([1, 2, 3, 4].map(() => container.blockchain.anchorLoanApplication(id)));
    expect(chain.sent.register).toBe(1);
    expect(record(app, id).application!.status).toBe('CONFIRMED');
  });

  it('anchors manual-review (NEEDS_REVIEW) applications with a null risk section', async () => {
    const chain = new FakeBlockchain();
    const app = testApp({ mlClient: fakeMlClient(), env: blockchainEnv, blockchainGateway: chain });
    const admin = await createUser(app, 'ADMIN');
    const borrower = await createUser(app, 'BORROWER', { monthlyRevenue: 100000, monthlyBusinessExpenses: 99500 });
    await request(app).post('/api/v1/loan-products').set(admin.auth).send(validProduct);
    const res = await submit(app, borrower);
    expect(res.body.data.assessmentStatus).toBe('NEEDS_REVIEW');
    expect(res.body.data.blockchain.application.status).toBe('CONFIRMED');
    expect(record(app, res.body.data.id).application!.snapshot.assessment).toMatchObject({
      status: 'NEEDS_REVIEW',
      riskScore: null,
      riskBand: null,
      modelVersion: null,
    });
  });

  it('does not anchor while the assessment failed (loan stays SUBMITTED)', async () => {
    const { app, chain, borrower, lender } = await world({ ml: fakeMlClient(() => { throw new AppError(503, 'ML_UNAVAILABLE', 'down'); }) });
    const res = await submit(app, borrower);
    expect(res.body.data.status).toBe('SUBMITTED');
    expect(res.body.data.blockchain).toBeUndefined();
    expect(chain.calls).toBe(0);
    const s = await status(app, borrower, res.body.data.id);
    expect(s.body.data.application.status).toBe('NOT_CONFIGURED');
    expect(s.body.data.verification.application.status).toBe('NOT_ANCHORED');
    const r = await retry(app, lender, res.body.data.id);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('LOAN_NOT_READY');
  });

  it('keeps the application when the chain is down, marks FAILED, and a retry anchors it', async () => {
    const chain = new FakeBlockchain();
    chain.down = true;
    const { app, borrower } = await world({ chain });
    const res = await submit(app, borrower);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PENDING_LENDER_DECISION');
    expect(res.body.data.blockchain.application).toMatchObject({ status: 'FAILED', error: { code: 'RPC_UNAVAILABLE' } });
    const hash = record(app, res.body.data.id).application!.hash;

    chain.down = false;
    const r = await retry(app, borrower, res.body.data.id);
    expect(r.status).toBe(200);
    expect(r.body.data.application).toMatchObject({ status: 'CONFIRMED', attempts: 2, applicationHash: hash });
    expect(r.body.data.verification.application.status).toBe('VERIFIED');
    expect(chain.sent.register).toBe(1);
  });

  it('after a timeout, the retry reads the contract and adopts the mined transaction (no second send)', async () => {
    const chain = new FakeBlockchain();
    chain.timeoutAfterMining = 1;
    const { app, borrower } = await world({ chain });
    const res = await submit(app, borrower);
    expect(res.body.data.blockchain.application.status).toBe('CONFIRMED'); // reconciled immediately from contract state
    expect(chain.sent.register).toBe(1);

    // A dropped transaction: FAILED with TX_TIMEOUT, then the retry sends again.
    chain.dropNext = 1;
    const second = await submit(app, borrower);
    expect(second.body.data.blockchain.application).toMatchObject({ status: 'FAILED', error: { code: 'TX_TIMEOUT' } });
    const r = await retry(app, borrower, second.body.data.id);
    expect(r.body.data.application.status).toBe('CONFIRMED');
    expect(chain.sent.register).toBe(3);
  });

  it('adopts an anchor that landed on-chain while the database still says FAILED', async () => {
    const chain = new FakeBlockchain();
    chain.down = true;
    const { app, borrower } = await world({ chain });
    const id = (await submit(app, borrower)).body.data.id;
    const op = record(app, id).application!;
    chain.down = false;
    // Simulate the transaction having reached the chain despite the reported failure.
    chain.applications.set(loanReferenceFor(id), { applicationHash: op.hash, requestedAmount: 10_000_000n, registeredAt: 1 });
    const r = await retry(app, borrower, id);
    expect(r.body.data.application.status).toBe('CONFIRMED');
    expect(chain.sent.register).toBe(0);
  });

  it('reports a contract revert (relayer not authorized) as FAILED without sending', async () => {
    const chain = new FakeBlockchain();
    chain.relayerAuthorized = false;
    const { app, borrower } = await world({ chain });
    const res = await submit(app, borrower);
    expect(res.body.data.blockchain.application).toMatchObject({ status: 'FAILED', error: { code: 'CONTRACT_REVERT' } });
    expect(res.body.data.blockchain.application.error.message).toContain('NotAuthorizedRelayer');
    expect(chain.txs.size).toBe(0);
  });

  it('rejects retry while a transaction is still pending', async () => {
    const { app, borrower } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    Object.assign(record(app, id).application!, { status: 'PENDING', updatedAt: new Date() });
    const r = await retry(app, borrower, id);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('BLOCKCHAIN_OPERATION_IN_PROGRESS');
  });
});

// ---------------------------------------------------------------- decisions

describe('lender decision recording', () => {
  it('lists blockchain metadata on lender applications', async () => {
    const { app, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    const list = await request(app).get('/api/v1/lender/applications').set(lender.auth);
    const item = list.body.data.find((x: { id: string }) => x.id === id);
    expect(item.blockchain).toMatchObject({ enabled: true, application: { status: 'CONFIRMED' }, decision: null });
  });

  it('records a reduced approval on-chain in paise and returns CONFIRMED', async () => {
    const { app, chain, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    const d = await decide(app, lender, id, approve(75000));
    expect(d.status).toBe(200);
    expect(d.body.data).toMatchObject({ status: 'APPROVED', approvedAmount: 75000 });
    expect(d.body.data.blockchain.decision).toMatchObject({ status: 'CONFIRMED', decision: 'APPROVED', approvedAmountPaise: '7500000' });
    const onChain = chain.decisions.get(loanReferenceFor(id))!;
    expect(onChain).toMatchObject({ decision: 1, approvedAmountPaise: 7_500_000n, decisionHash: d.body.data.blockchain.decision.decisionHash });
    const op = record(app, id).decision!;
    expect(onChain.lenderIdentityHash).toBe(lenderIdentityHash(lender.id, op.salt));
    expect(op.salt).not.toBe(record(app, id).application!.salt);
    expect(commitment(DECISION_DOMAIN, op.salt, op.snapshot)).toBe(onChain.decisionHash);
    expect(JSON.stringify(op.snapshot)).not.toContain(lender.id);
  });

  it('records a rejection with decision 2 and amount 0', async () => {
    const { app, chain, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    const d = await decide(app, lender, id, reject);
    expect(d.body.data.blockchain.decision).toMatchObject({ status: 'CONFIRMED', decision: 'REJECTED', approvedAmountPaise: '0' });
    expect(chain.decisions.get(loanReferenceFor(id))).toMatchObject({ decision: 2, approvedAmountPaise: 0n });
  });

  it('rejects a duplicate decision with 409 and never records a second one on-chain', async () => {
    const { app, chain, borrower, lender } = await world();
    const other = await createUser(app, 'LENDER');
    const id = (await submit(app, borrower)).body.data.id;
    expect((await decide(app, lender, id, approve(50000))).status).toBe(200);
    const again = await decide(app, lender, id, reject);
    expect(again.status).toBe(409);
    expect((await decide(app, other, id, approve(60000))).status).toBe(404);
    const callsBefore = chain.calls;
    const r = await retry(app, lender, id);
    expect(r.status).toBe(200);
    // Idempotent: everything CONFIRMED, so nothing is re-claimed or re-sent.
    expect(r.body.data.application.attempts).toBe(1);
    expect(r.body.data.decision.attempts).toBe(1);
    expect(chain.sent.decision).toBe(1);
    expect(chain.calls - callsBefore).toBe(2); // only the two verification reads
    expect(chain.decisions.get(loanReferenceFor(id))!.decision).toBe(1);
  });

  it('keeps the database decision when the chain fails, then records it on retry', async () => {
    const { app, chain, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    chain.down = true;
    const d = await decide(app, lender, id, approve(80000));
    expect(d.status).toBe(200);
    expect(d.body.data.status).toBe('APPROVED');
    expect(d.body.data.blockchain.decision).toMatchObject({ status: 'FAILED', error: { code: 'RPC_UNAVAILABLE' } });
    expect(app.repositories.loans.rows.get(id)!.status).toBe('APPROVED');
    expect(app.repositories.loanDecisions.rows.size).toBe(1);

    chain.down = false;
    const r = await retry(app, borrower, id);
    expect(r.body.data.decision).toMatchObject({ status: 'CONFIRMED', attempts: 2 });
    expect(r.body.data.verification.decision.status).toBe('VERIFIED');
    expect(chain.sent.decision).toBe(1);
  });

  it('anchors the application first when its anchor had failed, then records the decision', async () => {
    const chain = new FakeBlockchain();
    chain.down = true;
    const { app, borrower, lender } = await world({ chain });
    const id = (await submit(app, borrower)).body.data.id;
    chain.down = false;
    const d = await decide(app, lender, id, reject);
    expect(d.body.data.blockchain.application.status).toBe('CONFIRMED');
    expect(d.body.data.blockchain.decision.status).toBe('CONFIRMED');
  });

  it('marks the decision FAILED (APPLICATION_NOT_ANCHORED) when the application cannot be anchored', async () => {
    const chain = new FakeBlockchain();
    chain.down = true;
    const { app, borrower, lender } = await world({ chain });
    const id = (await submit(app, borrower)).body.data.id;
    const d = await decide(app, lender, id, reject);
    expect(d.status).toBe(200);
    expect(d.body.data.blockchain.decision).toMatchObject({ status: 'FAILED', error: { code: 'APPLICATION_NOT_ANCHORED' } });
    // A retry while still down makes one attempt per operation.
    const down = await retry(app, lender, id);
    expect(down.body.data.application).toMatchObject({ status: 'FAILED', attempts: 3 }); // submit, decision, retry
    expect(down.body.data.decision).toMatchObject({ status: 'FAILED', attempts: 2 });
    chain.down = false;
    const r2 = await retry(app, lender, id);
    expect(r2.body.data.application.status).toBe('CONFIRMED');
    expect(r2.body.data.decision.status).toBe('CONFIRMED');
  });
});

// ---------------------------------------------------------------- verification and access

describe('blockchain verification', () => {
  it('VERIFIED when database and chain agree; MISMATCH after the database is altered', async () => {
    const { app, borrower, lender } = await world();
    const id = (await submit(app, borrower)).body.data.id;
    await decide(app, lender, id, approve(70000));
    const ok = await status(app, lender, id);
    expect(ok.body.data.verification.application).toMatchObject({ status: 'VERIFIED', checks: { hashMatchesChain: true } });
    expect(ok.body.data.verification.decision.status).toBe('VERIFIED');
    expect(ok.body.data.verification.application.recomputedHash).toBe(ok.body.data.verification.application.onChainHash);

    // Tamper with the stored application and decision.
    app.repositories.loans.rows.get(id)!.purpose = 'Something else entirely';
    const dec = [...app.repositories.loanDecisions.rows.values()][0]!;
    dec.approvedAmount = 100000;
    const bad = await status(app, lender, id);
    expect(bad.body.data.verification.application).toMatchObject({
      status: 'MISMATCH',
      checks: { hashMatchesChain: false, storedHashMatchesChain: true },
    });
    expect(bad.body.data.verification.decision).toMatchObject({
      status: 'MISMATCH',
      checks: { hashMatchesChain: false, approvedAmountMatchesChain: false },
    });
  });

  it('reports PENDING and FAILED operations without claiming verification', async () => {
    const chain = new FakeBlockchain();
    chain.down = true;
    const { app, borrower } = await world({ chain });
    const id = (await submit(app, borrower)).body.data.id;
    expect((await status(app, borrower, id)).body.data.verification.application.status).toBe('FAILED');
    Object.assign(record(app, id).application!, { status: 'PENDING', updatedAt: new Date() });
    expect((await status(app, borrower, id)).body.data.verification.application.status).toBe('PENDING');
  });

  it('enforces access: owner, visible lender and admin only', async () => {
    const { app, borrower, lender, admin } = await world();
    const stranger = await createUser(app, 'BORROWER');
    const auditor = await createUser(app, 'AUDITOR');
    const id = (await submit(app, borrower)).body.data.id;
    expect((await request(app).get(`/api/v1/loans/${id}/blockchain`)).status).toBe(401);
    expect((await request(app).post(`/api/v1/loans/${id}/blockchain/retry`)).status).toBe(401);
    expect((await status(app, stranger, id)).status).toBe(404);
    expect((await retry(app, stranger, id)).status).toBe(404);
    expect((await status(app, auditor, id)).status).toBe(403);
    expect((await retry(app, auditor, id)).status).toBe(403);
    for (const u of [borrower, lender, admin]) expect((await status(app, u, id)).status).toBe(200);
    expect((await request(app).get('/api/v1/loans/not-an-id/blockchain').set(admin.auth)).status).toBe(400);

    // After the decision, only the deciding lender (assigned) still sees it.
    const other = await createUser(app, 'LENDER');
    await decide(app, lender, id, reject);
    expect((await status(app, other, id)).status).toBe(404);
    expect((await status(app, lender, id)).status).toBe(200);
  });
});

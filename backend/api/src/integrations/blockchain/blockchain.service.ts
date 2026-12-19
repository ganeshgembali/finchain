import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import { AppError } from '../../shared/errors.js';
import type { LoanDecision, LoanDecisionRepository } from '../../modules/decisions/types/decision.types.js';
import type { Actor, LoanService } from '../../modules/loans/service/loan.service.js';
import type { LoanApplication } from '../../modules/loans/types/loan.types.js';
import type { RiskAssessment, RiskAssessmentRepository } from '../../modules/risk/types/risk.types.js';
import type {
  ChainOperation,
  LoanBlockchainRecord,
  LoanBlockchainRepository,
  LoanBlockchainView,
  OperationError,
  OperationView,
  Section,
  SectionValue,
  VerificationResult,
} from '../../modules/blockchain/types/blockchain.types.js';
import { rupeesToPaise } from './blockchain.amounts.js';
import {
  APPLICATION_DOMAIN,
  DECISION_DOMAIN,
  commitment,
  lenderIdentityHash,
  loanReferenceFor,
  newSalt,
} from './blockchain.hash.js';
import { BlockchainError, CHAIN_DECISION, type BlockchainGateway, type TxResult } from './blockchain.types.js';

export interface BlockchainServiceDeps {
  /** null when BLOCKCHAIN_ENABLED=false: every method then returns DISABLED without any RPC call. */
  gateway: BlockchainGateway | null;
  records: LoanBlockchainRepository;
  loans: LoanService;
  risk: RiskAssessmentRepository;
  decisions: LoanDecisionRepository;
  /** BLOCKCHAIN_TX_TIMEOUT_MS. A PENDING attempt older than this plus a margin is considered abandoned. */
  txTimeoutMs: number;
  logger: Logger;
}

/** Loans in these states have finished assessment, so their application can be anchored. */
const ANCHORABLE = new Set(['PENDING_LENDER_DECISION', 'APPROVED', 'REJECTED', 'ACTIVE', 'PARTIALLY_REPAID', 'FULLY_REPAID', 'ON_HOLD']);
const STALE_MARGIN_MS = 30_000;

const same = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

const asOpError = (err: unknown): OperationError =>
  err instanceof BlockchainError
    ? { code: err.code, message: err.message.slice(0, 500) }
    : { code: 'BLOCKCHAIN_ERROR', message: 'Unexpected error while talking to the blockchain' };

// ------------------------------------------------------------------ snapshots (pure functions)

/**
 * Off-chain snapshot of the application at assessment time. Only its salted hash goes on-chain.
 * Contains no personal data (no name, PAN, contact details or borrower id). Built only from
 * fields that do not change after assessment, so it can be rebuilt later for verification.
 */
export function applicationSnapshot(loan: LoanApplication, risk: RiskAssessment | null) {
  const completed = loan.assessmentStatus === 'COMPLETED' && risk !== null;
  return {
    schema: 'udyamflow.application.v1',
    loanReference: loanReferenceFor(loan.id),
    loanNumber: loan.loanNumber,
    requestedAmountPaise: rupeesToPaise(loan.requestedAmount).toString(),
    tenureMonths: loan.tenureMonths,
    purpose: loan.purpose,
    cibil: { score: loan.cibil.score, source: loan.cibil.source, verificationStatus: loan.cibil.verificationStatus },
    assessment: {
      status: loan.assessmentStatus,
      riskAssessmentId: completed ? risk.id : null,
      riskScore: completed ? risk.defaultProbability : null,
      riskBand: completed ? risk.riskCategory : null,
      modelName: completed ? risk.modelType : null,
      modelVersion: completed ? risk.modelVersion : null,
      recommendedAmountPaise:
        completed && risk.recommendation.amount !== null ? rupeesToPaise(risk.recommendation.amount).toString() : null,
      assessedAt: completed ? risk.assessedAt.toISOString() : null,
    },
  };
}

export function decisionSnapshot(loan: LoanApplication, d: LoanDecision, applicationHash: string, lenderHash: string) {
  return {
    schema: 'udyamflow.decision.v1',
    loanReference: loanReferenceFor(loan.id),
    applicationHash,
    decisionId: d.id,
    decision: d.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    requestedAmountPaise: rupeesToPaise(loan.requestedAmount).toString(),
    approvedAmountPaise: rupeesToPaise(d.approvedAmount ?? 0).toString(),
    decisionNotes: d.decisionNotes,
    riskAssessmentId: d.riskAssessmentId,
    lenderIdentityHash: lenderHash,
    decidedAt: d.decidedAt.toISOString(),
  };
}

// ------------------------------------------------------------------ views (never include salt or snapshot)

function opView(op: ChainOperation): OperationView {
  return {
    status: op.status,
    transactionHash: op.transactionHash,
    blockNumber: op.blockNumber,
    confirmedAt: op.confirmedAt ? op.confirmedAt.toISOString() : null,
    error: op.error,
    attempts: op.attempts,
  };
}

const emptyOp = (status: 'DISABLED' | 'NOT_CONFIGURED'): OperationView => ({
  status,
  transactionHash: null,
  blockNumber: null,
  confirmedAt: null,
  error: null,
  attempts: 0,
});

export function disabledView(hasDecision: boolean): LoanBlockchainView {
  return {
    enabled: false,
    chainId: null,
    contractAddress: null,
    loanReference: null,
    application: { ...emptyOp('DISABLED'), applicationHash: null, requestedAmountPaise: null },
    decision: hasDecision
      ? { ...emptyOp('DISABLED'), decision: null, decisionHash: null, approvedAmountPaise: null, lenderIdentityHash: null }
      : null,
  };
}

function viewOf(
  gw: BlockchainGateway,
  loanId: string,
  record: LoanBlockchainRecord | null,
  hasDecision: boolean,
): LoanBlockchainView {
  const app = record?.application ?? null;
  const dec = record?.decision ?? null;
  return {
    enabled: true,
    chainId: record?.chainId ?? gw.chainId,
    contractAddress: record?.contractAddress ?? gw.contractAddress,
    loanReference: record?.loanReference ?? loanReferenceFor(loanId),
    application: app
      ? { ...opView(app), applicationHash: app.hash, requestedAmountPaise: app.amountPaise }
      : { ...emptyOp('NOT_CONFIGURED'), applicationHash: null, requestedAmountPaise: null },
    decision: dec
      ? {
          ...opView(dec),
          decision: dec.decision === CHAIN_DECISION.APPROVE ? 'APPROVED' : 'REJECTED',
          decisionHash: dec.hash,
          approvedAmountPaise: dec.amountPaise,
          lenderIdentityHash: dec.lenderIdentityHash,
        }
      : hasDecision
        ? { ...emptyOp('NOT_CONFIGURED'), decision: null, decisionHash: null, approvedAmountPaise: null, lenderIdentityHash: null }
        : null,
  };
}

// ------------------------------------------------------------------ service

export function createBlockchainService(deps: BlockchainServiceDeps) {
  const { gateway: gw, records, loans, risk, decisions, txTimeoutMs, logger } = deps;
  const log = logger.child({ component: 'blockchain' });

  /** Serializes operations on the same loan inside this process (the database CAS covers other processes). */
  const locks = new Map<string, Promise<unknown>>();
  function withLock<T>(loanId: string, fn: () => Promise<T>): Promise<T> {
    const prev = locks.get(loanId) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(fn);
    const tail = next.catch(() => undefined);
    locks.set(loanId, tail);
    void tail.then(() => {
      if (locks.get(loanId) === tail) locks.delete(loanId);
    });
    return next;
  }

  const isStale = (op: ChainOperation) => op.status === 'PENDING' && Date.now() - op.updatedAt.getTime() > txTimeoutMs + STALE_MARGIN_MS;
  /** FAILED, or PENDING but abandoned (e.g. the process stopped mid-transaction). */
  const retryable = (op: ChainOperation) => op.status === 'FAILED' || isStale(op);

  async function ensureRecord(gateway: BlockchainGateway, loanId: string) {
    return records.ensure(loanId, {
      loanReference: loanReferenceFor(loanId),
      chainId: gateway.chainId,
      contractAddress: gateway.contractAddress,
    });
  }

  /**
   * Runs one claimed attempt: read contract state, send if needed, save the tx hash, wait for the
   * receipt, and reconcile with the contract after any failure. Never throws.
   */
  async function execute<S extends Section>(
    loanId: string,
    section: S,
    op: SectionValue<S>,
    io: {
      readHash: () => Promise<string | null>;
      send: () => Promise<string>;
      findTx: () => Promise<{ transactionHash: string; blockNumber: number } | null>;
      duplicateRevert: string;
    },
  ): Promise<void> {
    const save = (patch: Partial<SectionValue<S>>) => records.update(loanId, section, op.operationId, patch);

    /** The contract already holds a record: confirm it if it is ours, otherwise flag the conflict. */
    async function adopt(onChainHash: string, fallbackTx: string | null): Promise<void> {
      if (!same(onChainHash, op.hash)) {
        await save({
          status: 'FAILED',
          error: { code: 'ONCHAIN_CONFLICT', message: 'The contract holds a different hash for this loan' },
        } as Partial<SectionValue<S>>);
        log.error({ loanId, section }, 'On-chain record conflicts with the stored commitment');
        return;
      }
      const tx = await io.findTx().catch(() => null);
      await save({
        status: 'CONFIRMED',
        transactionHash: tx?.transactionHash ?? fallbackTx,
        blockNumber: tx?.blockNumber ?? null,
        confirmedAt: new Date(),
        error: null,
      } as Partial<SectionValue<S>>);
      log.info({ loanId, section, tx: tx?.transactionHash ?? fallbackTx }, 'Reconciled with existing on-chain record');
    }

    /** After a timeout/revert/error, the contract is the source of truth. */
    async function reconcileOrFail(error: OperationError, txHash: string | null): Promise<void> {
      try {
        const onChain = await io.readHash();
        if (onChain) return await adopt(onChain, txHash);
      } catch {
        // Contract unreadable: record the original failure; a retry reads the contract first.
      }
      await save({ status: 'FAILED', error } as Partial<SectionValue<S>>);
      log.warn({ loanId, section, code: error.code }, 'Blockchain operation failed');
    }

    let txHash: string | null = null;
    try {
      const existing = await io.readHash();
      if (existing) return await adopt(existing, op.transactionHash);

      txHash = await io.send();
      await save({ transactionHash: txHash } as Partial<SectionValue<S>>); // saved before waiting
      const result: TxResult = await gwRequired().waitForTransaction(txHash);
      if (result.outcome === 'CONFIRMED') {
        await save({
          status: 'CONFIRMED',
          blockNumber: result.blockNumber,
          confirmedAt: new Date(),
          error: null,
        } as Partial<SectionValue<S>>);
        log.info({ loanId, section, tx: txHash, block: result.blockNumber }, 'Blockchain operation confirmed');
        return;
      }
      await reconcileOrFail(
        result.outcome === 'TIMEOUT'
          ? { code: 'TX_TIMEOUT', message: 'No confirmation within BLOCKCHAIN_TX_TIMEOUT_MS; retry checks the contract first' }
          : { code: 'TX_REVERTED', message: result.reason },
        txHash,
      );
    } catch (err) {
      const e = asOpError(err);
      // A duplicate revert means an earlier attempt landed: adopt it instead of failing.
      if (err instanceof BlockchainError && err.revertName === io.duplicateRevert) e.code = 'ALREADY_RECORDED';
      await reconcileOrFail(e, txHash).catch((x) => log.error({ err: x, loanId, section }, 'Could not save blockchain status'));
    }
  }

  function gwRequired(): BlockchainGateway {
    if (!gw) throw new BlockchainError('DISABLED', 'Blockchain integration is disabled');
    return gw;
  }

  /**
   * Claims the section for a new attempt. Reuses the stored hash/salt/snapshot on retry so the
   * same commitment is always sent. Returns null when nothing should be done now.
   */
  async function claim<S extends Section>(
    loanId: string,
    section: S,
    current: SectionValue<S> | null,
    build: () => Promise<SectionValue<S> | null>,
  ): Promise<SectionValue<S> | null> {
    if (current && !retryable(current)) return null; // CONFIRMED, or PENDING in progress
    const base = current ?? (await build());
    if (!base) return null;
    const attempt = {
      ...base,
      status: 'PENDING',
      operationId: randomUUID(),
      error: null,
      attempts: (current?.attempts ?? 0) + 1,
      updatedAt: new Date(),
    } as SectionValue<S>;
    const won = await records.claim(loanId, section, current?.operationId ?? null, attempt);
    return won ? attempt : null;
  }

  // ---------------------------------------------------------------- application anchor

  async function anchorUnlocked(loanId: string): Promise<void> {
    const gateway = gwRequired();
    const loan = await loans.findRaw(loanId);
    if (!loan || !ANCHORABLE.has(loan.status)) return;
    const record = await ensureRecord(gateway, loanId);
    const op = await claim(loanId, 'application', record.application, async () => {
      const latest = loan.assessmentStatus === 'COMPLETED' ? await risk.findLatestByLoanId(loanId) : null;
      const snapshot = applicationSnapshot(loan, latest);
      const salt = newSalt();
      return {
        status: 'PENDING',
        operationId: '',
        hash: commitment(APPLICATION_DOMAIN, salt, snapshot),
        salt,
        snapshot,
        amountPaise: snapshot.requestedAmountPaise,
        transactionHash: null,
        blockNumber: null,
        confirmedAt: null,
        error: null,
        attempts: 0,
        updatedAt: new Date(),
      };
    });
    if (!op) return;
    await execute(loanId, 'application', op, {
      readHash: async () => {
        const a = await gateway.getApplication(record.loanReference);
        return a.exists ? a.applicationHash : null;
      },
      send: () => gateway.sendRegisterApplication(record.loanReference, op.hash, BigInt(op.amountPaise)),
      findTx: () => gateway.findApplicationTransaction(record.loanReference),
      duplicateRevert: 'ApplicationAlreadyRegistered',
    });
  }

  // ---------------------------------------------------------------- decision record

  async function recordDecisionUnlocked(loanId: string): Promise<void> {
    const gateway = gwRequired();
    const loan = await loans.findRaw(loanId);
    const d = await decisions.findByLoanId(loanId);
    if (!loan || !d) return;

    let record = await ensureRecord(gateway, loanId);
    if (record.application?.status !== 'CONFIRMED') {
      // The contract requires the application first (e.g. the anchor failed earlier).
      await anchorUnlocked(loanId);
      record = (await records.findByLoanId(loanId))!;
    }
    const appHash = record.application?.hash;

    const op = await claim(loanId, 'decision', record.decision, async () => {
      if (!appHash) return null;
      const salt = newSalt();
      const lenderHash = lenderIdentityHash(d.lenderId, salt);
      const snapshot = decisionSnapshot(loan, d, appHash, lenderHash);
      return {
        status: 'PENDING',
        operationId: '',
        hash: commitment(DECISION_DOMAIN, salt, snapshot),
        salt,
        snapshot,
        amountPaise: snapshot.approvedAmountPaise,
        decision: d.decision === 'APPROVE' ? CHAIN_DECISION.APPROVE : CHAIN_DECISION.REJECT,
        lenderIdentityHash: lenderHash,
        transactionHash: null,
        blockNumber: null,
        confirmedAt: null,
        error: null,
        attempts: 0,
        updatedAt: new Date(),
      };
    });
    if (!op) {
      if (!appHash && !record.decision) log.warn({ loanId }, 'Decision not recorded on-chain: application is not anchored');
      return;
    }
    if (record.application?.status !== 'CONFIRMED') {
      await records.update(loanId, 'decision', op.operationId, {
        status: 'FAILED',
        error: { code: 'APPLICATION_NOT_ANCHORED', message: 'The application must be anchored before the decision' },
      });
      return;
    }
    await execute(loanId, 'decision', op, {
      readHash: async () => {
        const r = await gateway.getDecision(record.loanReference);
        return r.decision === 0 ? null : r.decisionHash;
      },
      send: () =>
        gateway.sendRecordDecision(record.loanReference, op.decision, BigInt(op.amountPaise), op.hash, op.lenderIdentityHash),
      findTx: () => gateway.findDecisionTransaction(record.loanReference),
      duplicateRevert: 'DecisionAlreadyRecorded',
    });
  }

  // ---------------------------------------------------------------- status and verification

  async function viewFor(loanId: string): Promise<LoanBlockchainView> {
    const hasDecision = !!(await decisions.findByLoanId(loanId));
    if (!gw) return disabledView(hasDecision);
    return viewOf(gw, loanId, await records.findByLoanId(loanId), hasDecision);
  }

  const verification = (
    status: VerificationResult['status'],
    message: string,
    extra: Partial<VerificationResult> = {},
  ): VerificationResult => ({ status, message, onChainHash: null, recomputedHash: null, checks: null, ...extra });

  function verifyNonConfirmed(op: ChainOperation | null): VerificationResult | null {
    if (!gw) return verification('DISABLED', 'Blockchain integration is disabled');
    if (!op) return verification('NOT_ANCHORED', 'Nothing has been recorded on-chain for this loan yet');
    if (op.status === 'PENDING') return verification('PENDING', 'The transaction is not confirmed yet');
    if (op.status === 'FAILED') return verification('FAILED', op.error?.message ?? 'The on-chain operation failed');
    return null;
  }

  async function verifyApplication(loanId: string): Promise<VerificationResult> {
    const record = gw ? await records.findByLoanId(loanId) : null;
    const op = record?.application ?? null;
    const early = verifyNonConfirmed(op);
    if (early || !op || !record) return early!;
    const loan = await loans.findRaw(loanId);
    if (!loan) return verification('MISMATCH', 'The loan no longer exists');
    const latest = loan.assessmentStatus === 'COMPLETED' ? await risk.findLatestByLoanId(loanId) : null;
    const recomputedHash = commitment(APPLICATION_DOMAIN, op.salt, applicationSnapshot(loan, latest));
    let onChain;
    try {
      onChain = await gw!.getApplication(record.loanReference);
    } catch (err) {
      return verification('FAILED', `Could not read the contract: ${asOpError(err).message}`, { recomputedHash });
    }
    if (!onChain.exists) return verification('NOT_ANCHORED', 'The contract has no record for this loan', { recomputedHash });
    const checks = {
      hashMatchesChain: same(recomputedHash, onChain.applicationHash),
      storedHashMatchesChain: same(op.hash, onChain.applicationHash),
      requestedAmountMatchesChain: onChain.requestedAmountPaise === rupeesToPaise(loan.requestedAmount),
    };
    const ok = Object.values(checks).every(Boolean);
    return verification(
      ok ? 'VERIFIED' : 'MISMATCH',
      ok ? 'The current application data matches the on-chain hash' : 'The application data differs from what was anchored',
      { onChainHash: onChain.applicationHash, recomputedHash, checks },
    );
  }

  async function verifyDecision(loanId: string): Promise<VerificationResult> {
    const record = gw ? await records.findByLoanId(loanId) : null;
    const op = record?.decision ?? null;
    const early = verifyNonConfirmed(op);
    if (early || !op || !record) return early!;
    const [loan, d] = await Promise.all([loans.findRaw(loanId), decisions.findByLoanId(loanId)]);
    if (!loan || !d || !record.application) return verification('MISMATCH', 'The decision record no longer exists');
    const lenderHash = lenderIdentityHash(d.lenderId, op.salt);
    const recomputedHash = commitment(DECISION_DOMAIN, op.salt, decisionSnapshot(loan, d, record.application.hash, lenderHash));
    let onChain;
    try {
      onChain = await gw!.getDecision(record.loanReference);
    } catch (err) {
      return verification('FAILED', `Could not read the contract: ${asOpError(err).message}`, { recomputedHash });
    }
    if (onChain.decision === 0) return verification('NOT_ANCHORED', 'The contract has no decision for this loan', { recomputedHash });
    const checks = {
      hashMatchesChain: same(recomputedHash, onChain.decisionHash),
      storedHashMatchesChain: same(op.hash, onChain.decisionHash),
      decisionMatchesChain: onChain.decision === (d.decision === 'APPROVE' ? CHAIN_DECISION.APPROVE : CHAIN_DECISION.REJECT),
      approvedAmountMatchesChain: onChain.approvedAmountPaise === rupeesToPaise(d.approvedAmount ?? 0),
      lenderIdentityMatchesChain: same(lenderHash, onChain.lenderIdentityHash),
    };
    const ok = Object.values(checks).every(Boolean);
    return verification(
      ok ? 'VERIFIED' : 'MISMATCH',
      ok ? 'The current decision data matches the on-chain hash' : 'The decision data differs from what was recorded',
      { onChainHash: onChain.decisionHash, recomputedHash, checks },
    );
  }

  /** Internal entry points never throw: blockchain trouble must not break lending. */
  async function safely(loanId: string, what: string, fn: () => Promise<void>): Promise<LoanBlockchainView> {
    if (!gw) return disabledView(!!(await decisions.findByLoanId(loanId).catch(() => null)));
    try {
      await withLock(loanId, fn);
    } catch (err) {
      log.error({ err, loanId }, `Blockchain ${what} did not complete`);
    }
    return viewFor(loanId).catch(() => viewOf(gw, loanId, null, false));
  }

  async function getLoanBlockchainStatus(actor: Actor, loanId: string) {
    await loans.getForActor(actor, loanId);
    const view = await viewFor(loanId);
    const [application, decision] = await Promise.all([
      verifyApplication(loanId),
      view.decision ? verifyDecision(loanId) : Promise.resolve(null),
    ]);
    return { loanId, ...view, verification: { application, decision } };
  }

  return {
    enabled: gw !== null,

    /**
     * Anchors the application once it has finished assessment (PENDING_LENDER_DECISION).
     * Idempotent: a CONFIRMED or in-progress anchor is left alone. Never throws.
     */
    anchorLoanApplication(loanId: string) {
      return safely(loanId, 'anchor', () => anchorUnlocked(loanId));
    },

    /** Records the stored lender decision on-chain (anchoring first if needed). Never throws. */
    recordLenderDecision(loanId: string) {
      return safely(loanId, 'decision record', () => recordDecisionUnlocked(loanId));
    },

    /** Status for many loans, for list views. No RPC calls. */
    async getStatuses(loanIds: string[], decided: Set<string>): Promise<Map<string, LoanBlockchainView>> {
      if (!gw) return new Map(loanIds.map((id) => [id, disabledView(decided.has(id))]));
      const found = await records.findManyByLoanIds(loanIds);
      return new Map(loanIds.map((id) => [id, viewOf(gw, id, found.get(id) ?? null, decided.has(id))]));
    },

    /** Status plus hash verification for one loan the actor can see (404 otherwise). Read-only. */
    getLoanBlockchainStatus,

    verifyLoanApplicationHash: verifyApplication,
    verifyDecisionHash: verifyDecision,

    /**
     * Retries whatever is not yet confirmed: the application anchor, then the decision.
     * Reads the contract before sending, so a transaction that landed after a timeout is
     * adopted rather than duplicated.
     */
    async retryBlockchainOperation(actor: Actor, loanId: string) {
      const loan = await loans.getForActor(actor, loanId);
      if (!gw) throw new AppError(409, 'BLOCKCHAIN_DISABLED', 'Blockchain integration is disabled on this server');
      if (!ANCHORABLE.has(loan.status)) {
        throw new AppError(409, 'LOAN_NOT_READY', 'The application is anchored after its assessment completes', {
          status: loan.status,
        });
      }
      const record = await records.findByLoanId(loanId);
      for (const op of [record?.application, record?.decision]) {
        if (op?.status === 'PENDING' && !isStale(op)) {
          throw new AppError(409, 'BLOCKCHAIN_OPERATION_IN_PROGRESS', 'A blockchain transaction for this loan is still pending');
        }
      }
      // Recording the decision anchors the application first when needed, so one attempt each.
      await withLock(loanId, () => (loan.decisionId ? recordDecisionUnlocked(loanId) : anchorUnlocked(loanId)));
      return getLoanBlockchainStatus(actor, loanId);
    },
  };
}

export type BlockchainService = ReturnType<typeof createBlockchainService>;

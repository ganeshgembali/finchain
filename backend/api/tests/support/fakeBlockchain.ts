import { keccak256, toUtf8Bytes } from 'ethers';
import {
  BlockchainError,
  type BlockchainGateway,
  type OnChainApplication,
  type OnChainDecision,
  type TxResult,
} from '../../src/integrations/blockchain/blockchain.types.js';

const ZERO = `0x${'0'.repeat(64)}`;

interface Tx {
  kind: 'register' | 'decision';
  loanReference: string;
  blockNumber: number;
  /** false: the transaction was dropped and never mined. */
  mined: boolean;
}

/**
 * In-memory LoanAuditRegistry with the same rules as the Solidity contract (see
 * backend/blockchain/test for the real contract tests). Knobs simulate outages, timeouts
 * and reverts. Used ONLY by API tests.
 */
export class FakeBlockchain implements BlockchainGateway {
  readonly chainId = 31337;
  readonly contractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
  readonly relayerAddress = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';

  readonly applications = new Map<string, { applicationHash: string; requestedAmount: bigint; registeredAt: number }>();
  readonly decisions = new Map<string, Omit<OnChainDecision, 'decidedAt'> & { decidedAt: number }>();
  readonly txs = new Map<string, Tx>();
  readonly sent = { register: 0, decision: 0 };
  /** Number of RPC calls of any kind (a disabled integration must make none). */
  calls = 0;

  /** Every call throws RPC_UNAVAILABLE. */
  down = false;
  relayerAuthorized = true;
  /** The next N transactions are mined, but waitForTransaction reports TIMEOUT. */
  timeoutAfterMining = 0;
  /** The next N transactions are dropped (never mined) and waitForTransaction reports TIMEOUT. */
  dropNext = 0;
  private block = 0;
  private nonce = 0;

  private rpc() {
    this.calls++;
    if (this.down) throw new BlockchainError('RPC_UNAVAILABLE', 'The blockchain RPC endpoint is unreachable');
  }
  private revert(name: string): never {
    throw new BlockchainError('CONTRACT_REVERT', `The contract rejected the operation: ${name}`, name);
  }
  private newTx(kind: Tx['kind'], loanReference: string, apply: () => void): string {
    const hash = keccak256(toUtf8Bytes(`tx:${++this.nonce}`));
    const dropped = this.dropNext > 0;
    if (dropped) this.dropNext--;
    else apply();
    this.txs.set(hash, { kind, loanReference, blockNumber: dropped ? -1 : ++this.block, mined: !dropped });
    return hash;
  }

  async checkReadiness() {
    this.rpc();
    if (!this.relayerAuthorized) throw new BlockchainError('RELAYER_NOT_AUTHORIZED', 'not authorized');
  }

  async getApplication(ref: string): Promise<OnChainApplication> {
    this.rpc();
    const a = this.applications.get(ref);
    return a
      ? { exists: true, applicationHash: a.applicationHash, requestedAmountPaise: a.requestedAmount, registeredAt: a.registeredAt }
      : { exists: false, applicationHash: ZERO, requestedAmountPaise: 0n, registeredAt: 0 };
  }

  async getDecision(ref: string): Promise<OnChainDecision> {
    this.rpc();
    return (
      this.decisions.get(ref) ?? {
        decision: 0,
        approvedAmountPaise: 0n,
        decisionHash: ZERO,
        lenderIdentityHash: ZERO,
        decidedAt: 0,
      }
    );
  }

  async sendRegisterApplication(ref: string, applicationHash: string, requestedAmount: bigint) {
    this.rpc();
    if (!this.relayerAuthorized) this.revert('NotAuthorizedRelayer');
    if (ref === ZERO) this.revert('EmptyLoanReference');
    if (applicationHash === ZERO) this.revert('EmptyApplicationHash');
    if (requestedAmount === 0n) this.revert('ZeroRequestedAmount');
    if (this.applications.has(ref)) this.revert('ApplicationAlreadyRegistered');
    this.sent.register++;
    return this.newTx('register', ref, () =>
      this.applications.set(ref, { applicationHash, requestedAmount, registeredAt: Date.now() }),
    );
  }

  async sendRecordDecision(ref: string, decision: number, approved: bigint, decisionHash: string, lenderHash: string) {
    this.rpc();
    if (!this.relayerAuthorized) this.revert('NotAuthorizedRelayer');
    const app = this.applications.get(ref);
    if (!app) this.revert('ApplicationNotFound');
    if (this.decisions.has(ref)) this.revert('DecisionAlreadyRecorded');
    if (decisionHash === ZERO) this.revert('EmptyDecisionHash');
    if (lenderHash === ZERO) this.revert('EmptyLenderIdentityHash');
    if (decision === 1) {
      if (approved === 0n) this.revert('ZeroApprovedAmount');
      if (approved > app.requestedAmount) this.revert('ApprovedAmountExceedsRequested');
    } else if (decision === 2) {
      if (approved !== 0n) this.revert('RejectionMustHaveZeroAmount');
    } else this.revert('InvalidDecision');
    this.sent.decision++;
    return this.newTx('decision', ref, () =>
      this.decisions.set(ref, {
        decision,
        approvedAmountPaise: approved,
        decisionHash,
        lenderIdentityHash: lenderHash,
        decidedAt: Date.now(),
      }),
    );
  }

  async waitForTransaction(hash: string): Promise<TxResult> {
    this.rpc();
    const tx = this.txs.get(hash);
    if (!tx || !tx.mined) return { outcome: 'TIMEOUT', transactionHash: hash, reason: 'No receipt yet' };
    if (this.timeoutAfterMining > 0) {
      this.timeoutAfterMining--;
      return { outcome: 'TIMEOUT', transactionHash: hash, reason: 'No receipt yet' };
    }
    return { outcome: 'CONFIRMED', transactionHash: hash, blockNumber: tx.blockNumber };
  }

  private find(kind: Tx['kind'], ref: string) {
    this.rpc();
    for (const [hash, tx] of this.txs) {
      if (tx.kind === kind && tx.loanReference === ref && tx.mined) return { transactionHash: hash, blockNumber: tx.blockNumber };
    }
    return null;
  }
  async findApplicationTransaction(ref: string) {
    return this.find('register', ref);
  }
  async findDecisionTransaction(ref: string) {
    return this.find('decision', ref);
  }
}

/** Env that turns the integration on (values are well-known Hardhat dev defaults, not secrets). */
export const blockchainEnv = {
  BLOCKCHAIN_ENABLED: 'true',
  BLOCKCHAIN_RPC_URL: 'http://127.0.0.1:8545',
  BLOCKCHAIN_CHAIN_ID: '31337',
  BLOCKCHAIN_CONTRACT_ADDRESS: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
  BLOCKCHAIN_RELAYER_PRIVATE_KEY: `0x${'11'.repeat(32)}`,
};

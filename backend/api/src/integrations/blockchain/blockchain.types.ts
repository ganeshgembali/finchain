/** On-chain decision codes (LoanAuditRegistry). */
export const CHAIN_DECISION = { APPROVE: 1, REJECT: 2 } as const;

/**
 * Status of one blockchain operation (application anchor or decision record).
 * DISABLED: BLOCKCHAIN_ENABLED=false. NOT_CONFIGURED is reported only if enabled without a client.
 * PENDING: claimed or sent but no confirmed receipt yet. CONFIRMED: receipt with status 1 and the
 * configured confirmations. FAILED: not recorded; safe to retry.
 */
export type OperationStatus = 'DISABLED' | 'NOT_CONFIGURED' | 'PENDING' | 'CONFIRMED' | 'FAILED';

export type VerificationStatus = 'VERIFIED' | 'MISMATCH' | 'NOT_ANCHORED' | 'PENDING' | 'FAILED' | 'DISABLED';

export interface TxConfirmation {
  outcome: 'CONFIRMED';
  transactionHash: string;
  blockNumber: number;
}
export interface TxFailure {
  outcome: 'REVERTED' | 'TIMEOUT';
  transactionHash: string;
  reason: string;
}
export type TxResult = TxConfirmation | TxFailure;

export interface OnChainApplication {
  exists: boolean;
  applicationHash: string;
  requestedAmountPaise: bigint;
  registeredAt: number;
}

export interface OnChainDecision {
  decision: number; // 0 none, 1 approved, 2 rejected
  approvedAmountPaise: bigint;
  decisionHash: string;
  lenderIdentityHash: string;
  decidedAt: number;
}

/**
 * Thin contract client. The real implementation uses ethers (blockchain.client.ts); tests use an
 * in-memory fake with the same rules. Every write is preflighted with eth_call so contract
 * reverts are reported before a transaction is sent.
 */
export interface BlockchainGateway {
  readonly chainId: number;
  readonly contractAddress: string;
  readonly relayerAddress: string;
  /** Throws BlockchainError when the chain id, contract code, relayer authorization or owner is wrong. */
  checkReadiness(expectedOwner?: string): Promise<void>;
  getApplication(loanReference: string): Promise<OnChainApplication>;
  getDecision(loanReference: string): Promise<OnChainDecision>;
  /** Sends the transaction and returns its hash without waiting (so it can be saved first). */
  sendRegisterApplication(loanReference: string, applicationHash: string, requestedAmountPaise: bigint): Promise<string>;
  sendRecordDecision(
    loanReference: string,
    decision: number,
    approvedAmountPaise: bigint,
    decisionHash: string,
    lenderIdentityHash: string,
  ): Promise<string>;
  /** Waits for the receipt and the configured confirmations, up to the configured timeout. */
  waitForTransaction(transactionHash: string): Promise<TxResult>;
  /** Transaction that registered/decided `loanReference`, from contract events (for reconciliation). */
  findApplicationTransaction(loanReference: string): Promise<{ transactionHash: string; blockNumber: number } | null>;
  findDecisionTransaction(loanReference: string): Promise<{ transactionHash: string; blockNumber: number } | null>;
}

/** Error with a code and a message that is safe to store and show (no URLs, keys or stack). */
export class BlockchainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    /** Custom error name decoded from a contract revert, when available. */
    public readonly revertName?: string,
  ) {
    super(message);
    this.name = 'BlockchainError';
  }
}

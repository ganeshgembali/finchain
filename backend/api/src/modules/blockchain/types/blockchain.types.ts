import type { OperationStatus, VerificationStatus } from '../../../integrations/blockchain/blockchain.types.js';

/** Stored state of one on-chain operation. Statuses here are only PENDING, CONFIRMED or FAILED. */
export type StoredOperationStatus = Extract<OperationStatus, 'PENDING' | 'CONFIRMED' | 'FAILED'>;

export interface OperationError {
  code: string;
  message: string;
}

export interface ChainOperation {
  status: StoredOperationStatus;
  /** Random id of the current attempt. Every write is compare-and-set on it (single writer). */
  operationId: string;
  /** Commitment sent on-chain (applicationHash or decisionHash). Stable across retries. */
  hash: string;
  /** 32-byte random salt. Stored here only; never returned by the API. */
  salt: string;
  /** Canonical snapshot the commitment was computed from (no personal data). Never returned by the API. */
  snapshot: Record<string, unknown>;
  /** requestedAmount (application) or approvedAmount (decision), in paise, as a decimal string. */
  amountPaise: string;
  transactionHash: string | null;
  blockNumber: number | null;
  confirmedAt: Date | null;
  error: OperationError | null;
  attempts: number;
  updatedAt: Date;
}

export interface DecisionOperation extends ChainOperation {
  /** On-chain code: 1 approved, 2 rejected. */
  decision: number;
  lenderIdentityHash: string;
}

export interface LoanBlockchainRecord {
  id: string;
  loanId: string;
  loanReference: string;
  chainId: number;
  contractAddress: string;
  application: ChainOperation | null;
  decision: DecisionOperation | null;
  createdAt: Date;
  updatedAt: Date;
}

export type Section = 'application' | 'decision';
export type SectionValue<S extends Section> = S extends 'application' ? ChainOperation : DecisionOperation;

export interface LoanBlockchainRepository {
  findByLoanId(loanId: string): Promise<LoanBlockchainRecord | null>;
  findManyByLoanIds(loanIds: string[]): Promise<Map<string, LoanBlockchainRecord>>;
  /** Returns the record for the loan, creating an empty one if needed (safe under concurrency). */
  ensure(
    loanId: string,
    base: Pick<LoanBlockchainRecord, 'loanReference' | 'chainId' | 'contractAddress'>,
  ): Promise<LoanBlockchainRecord>;
  /**
   * Compare-and-set of a whole section: replaces it only if its current operationId equals
   * `expectedOperationId` (null = the section is empty). Returns null when another attempt won.
   */
  claim<S extends Section>(
    loanId: string,
    section: S,
    expectedOperationId: string | null,
    value: SectionValue<S>,
  ): Promise<LoanBlockchainRecord | null>;
  /** Updates fields of the section if it still belongs to `operationId`. Returns null otherwise. */
  update<S extends Section>(
    loanId: string,
    section: S,
    operationId: string,
    patch: Partial<SectionValue<S>>,
  ): Promise<LoanBlockchainRecord | null>;
}

// ------------------------------------------------------------------ API views (no salts, no snapshots)

export interface OperationView {
  status: OperationStatus;
  transactionHash: string | null;
  blockNumber: number | null;
  confirmedAt: string | null;
  error: OperationError | null;
  attempts: number;
}

export interface ApplicationAnchorView extends OperationView {
  applicationHash: string | null;
  requestedAmountPaise: string | null;
}

export interface DecisionRecordView extends OperationView {
  decision: 'APPROVED' | 'REJECTED' | null;
  decisionHash: string | null;
  approvedAmountPaise: string | null;
  lenderIdentityHash: string | null;
}

export interface LoanBlockchainView {
  enabled: boolean;
  chainId: number | null;
  contractAddress: string | null;
  loanReference: string | null;
  application: ApplicationAnchorView;
  /** null until a lender decision exists for the loan. */
  decision: DecisionRecordView | null;
}

export interface VerificationResult {
  status: VerificationStatus;
  message: string;
  /** Hash recorded on-chain (null when not anchored or unreadable). */
  onChainHash: string | null;
  /** Hash recomputed now from the current database records and the stored salt. */
  recomputedHash: string | null;
  checks: Record<string, boolean> | null;
}

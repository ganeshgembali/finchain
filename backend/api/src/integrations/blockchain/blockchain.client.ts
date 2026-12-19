import {
  Contract,
  FetchRequest,
  JsonRpcProvider,
  Network,
  NonceManager,
  Wallet,
  getAddress,
  isError,
} from 'ethers';
import type { Logger } from 'pino';
import abi from './LoanAuditRegistry.abi.json' with { type: 'json' };
import type { BlockchainConfig } from './blockchain.config.js';
import {
  BlockchainError,
  type BlockchainGateway,
  type OnChainApplication,
  type OnChainDecision,
  type TxResult,
} from './blockchain.types.js';

const RPC_REQUEST_TIMEOUT_MS = 10_000;

/** Removes URLs (the RPC URL may embed an API key) and caps length. */
const sanitize = (text: string) => text.replace(/[a-z]+:\/\/\S+/gi, '<url>').slice(0, 300);

/**
 * Maps ethers/RPC errors to a BlockchainError with a code and a message that is safe to store.
 * The private key never appears in ethers errors; URLs are stripped anyway.
 */
export function toBlockchainError(err: unknown): BlockchainError {
  if (err instanceof BlockchainError) return err;
  if (isError(err, 'CALL_EXCEPTION')) {
    const name = err.revert?.name;
    return new BlockchainError('CONTRACT_REVERT', `The contract rejected the operation${name ? `: ${name}` : ''}`, name ?? undefined);
  }
  if (isError(err, 'INSUFFICIENT_FUNDS')) {
    return new BlockchainError('INSUFFICIENT_FUNDS', 'The relayer wallet has insufficient funds for gas');
  }
  if (isError(err, 'NONCE_EXPIRED') || isError(err, 'REPLACEMENT_UNDERPRICED') || isError(err, 'TRANSACTION_REPLACED')) {
    return new BlockchainError('NONCE_ERROR', 'Transaction nonce conflict; retry the operation');
  }
  if (isError(err, 'TIMEOUT')) return new BlockchainError('TIMEOUT', 'Timed out waiting for the blockchain');
  const text = String((err as { shortMessage?: string; message?: string })?.shortMessage ?? (err as Error)?.message ?? err);
  const causeCode = (err as { cause?: { code?: string } })?.cause?.code ?? (err as { code?: string })?.code;
  if (
    isError(err, 'NETWORK_ERROR') ||
    isError(err, 'SERVER_ERROR') ||
    /ECONNREFUSED|ENOTFOUND|ECONNRESET|EHOSTUNREACH|ETIMEDOUT/.test(`${causeCode ?? ''} ${text}`)
  ) {
    return new BlockchainError('RPC_UNAVAILABLE', 'The blockchain RPC endpoint is unreachable');
  }
  return new BlockchainError('BLOCKCHAIN_ERROR', sanitize(text));
}

export function createEthersGateway(cfg: BlockchainConfig, logger: Logger): BlockchainGateway {
  const request = new FetchRequest(cfg.rpcUrl);
  request.timeout = RPC_REQUEST_TIMEOUT_MS;
  // staticNetwork: never auto-detect (no endless retry loop when the node is down).
  const network = Network.from(cfg.chainId);
  const provider = new JsonRpcProvider(request, network, { staticNetwork: network });
  const wallet = new Wallet(cfg.relayerPrivateKey, provider);
  const signer = new NonceManager(wallet);
  const contractAddress = getAddress(cfg.contractAddress);
  const contract = new Contract(contractAddress, abi, signer);

  async function call<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      const e = toBlockchainError(err);
      if (e.code === 'NONCE_ERROR') signer.reset();
      throw e;
    }
  }

  // ethers Contract methods are dynamically typed; this keeps the call sites readable.
  const fn = (name: string) => contract.getFunction(name);

  return {
    chainId: cfg.chainId,
    contractAddress,
    relayerAddress: wallet.address,

    async checkReadiness(expectedOwner?: string) {
      const reported = await call(() => provider.send('eth_chainId', []));
      if (Number(BigInt(reported)) !== cfg.chainId) {
        throw new BlockchainError('WRONG_CHAIN', `RPC reports chain id ${Number(BigInt(reported))}, expected ${cfg.chainId}`);
      }
      const code = await call(() => provider.getCode(contractAddress));
      if (!code || code === '0x') throw new BlockchainError('NO_CONTRACT', 'No contract code at BLOCKCHAIN_CONTRACT_ADDRESS');
      const authorized = await call(() => fn('isRelayer').staticCall(wallet.address) as Promise<boolean>);
      if (!authorized) {
        throw new BlockchainError('RELAYER_NOT_AUTHORIZED', `Relayer ${wallet.address} is not authorized on the contract`);
      }
      if (expectedOwner) {
        const owner = (await call(() => fn('owner').staticCall() as Promise<string>)) as string;
        if (getAddress(owner) !== getAddress(expectedOwner)) {
          throw new BlockchainError('OWNER_MISMATCH', 'Contract owner differs from BLOCKCHAIN_OWNER_ADDRESS');
        }
      }
      logger.info({ chainId: cfg.chainId, contractAddress, relayer: wallet.address }, 'Blockchain connection verified');
    },

    async getApplication(loanReference): Promise<OnChainApplication> {
      const r = await call(() => fn('getApplication').staticCall(loanReference));
      return {
        exists: Boolean(r[0]),
        applicationHash: String(r[1]),
        requestedAmountPaise: BigInt(r[2]),
        registeredAt: Number(r[3]),
      };
    },

    async getDecision(loanReference): Promise<OnChainDecision> {
      const r = await call(() => fn('getDecision').staticCall(loanReference));
      return {
        decision: Number(r[0]),
        approvedAmountPaise: BigInt(r[1]),
        decisionHash: String(r[2]),
        lenderIdentityHash: String(r[3]),
        decidedAt: Number(r[4]),
      };
    },

    async sendRegisterApplication(loanReference, applicationHash, requestedAmountPaise) {
      const args = [loanReference, applicationHash, requestedAmountPaise] as const;
      await call(() => fn('registerApplication').staticCall(...args)); // preflight: decode reverts, spend no gas
      const tx = await call(() => fn('registerApplication').send(...args));
      return tx.hash as string;
    },

    async sendRecordDecision(loanReference, decision, approvedAmountPaise, decisionHash, lenderIdentityHash) {
      const args = [loanReference, decision, approvedAmountPaise, decisionHash, lenderIdentityHash] as const;
      await call(() => fn('recordDecision').staticCall(...args));
      const tx = await call(() => fn('recordDecision').send(...args));
      return tx.hash as string;
    },

    async waitForTransaction(transactionHash): Promise<TxResult> {
      try {
        const receipt = await provider.waitForTransaction(transactionHash, cfg.confirmations, cfg.txTimeoutMs);
        if (!receipt) return { outcome: 'TIMEOUT', transactionHash, reason: 'No receipt yet' };
        if (receipt.status !== 1) return { outcome: 'REVERTED', transactionHash, reason: 'Transaction reverted on-chain' };
        return { outcome: 'CONFIRMED', transactionHash, blockNumber: receipt.blockNumber };
      } catch (err) {
        const e = toBlockchainError(err);
        if (e.code === 'TIMEOUT') return { outcome: 'TIMEOUT', transactionHash, reason: e.message };
        throw e;
      }
    },

    async findApplicationTransaction(loanReference) {
      const logs = await call(() => contract.queryFilter(contract.filters.LoanAnchored!(loanReference)));
      const log = logs[0];
      return log ? { transactionHash: log.transactionHash, blockNumber: log.blockNumber } : null;
    },

    async findDecisionTransaction(loanReference) {
      const logs = await call(() => contract.queryFilter(contract.filters.DecisionRecorded!(loanReference)));
      const log = logs[0];
      return log ? { transactionHash: log.transactionHash, blockNumber: log.blockNumber } : null;
    },
  };
}

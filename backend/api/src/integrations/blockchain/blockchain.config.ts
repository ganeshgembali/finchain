import type { Config } from '../../config/env.js';

export interface BlockchainConfig {
  enabled: boolean;
  rpcUrl: string;
  chainId: number;
  contractAddress: string;
  relayerPrivateKey: string;
  ownerAddress?: string | undefined;
  confirmations: number;
  txTimeoutMs: number;
}

/** null when disabled. Env validation already guarantees the required fields when enabled. */
export function blockchainConfigFrom(config: Config): BlockchainConfig | null {
  if (!config.BLOCKCHAIN_ENABLED) return null;
  return {
    enabled: true,
    rpcUrl: config.BLOCKCHAIN_RPC_URL!,
    chainId: config.BLOCKCHAIN_CHAIN_ID!,
    contractAddress: config.BLOCKCHAIN_CONTRACT_ADDRESS!,
    relayerPrivateKey: config.BLOCKCHAIN_RELAYER_PRIVATE_KEY!,
    ownerAddress: config.BLOCKCHAIN_OWNER_ADDRESS,
    confirmations: config.BLOCKCHAIN_CONFIRMATIONS,
    txTimeoutMs: config.BLOCKCHAIN_TX_TIMEOUT_MS,
  };
}

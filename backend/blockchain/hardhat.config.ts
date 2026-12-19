import path from 'node:path';
import { subtask } from 'hardhat/config';
import { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } from 'hardhat/builtin-tasks/task-names';
import type { HardhatUserConfig } from 'hardhat/config';
import '@nomicfoundation/hardhat-toolbox';

const SOLC_VERSION = '0.8.28';

/**
 * Use the solcjs compiler from the pinned `solc` npm package instead of downloading one from
 * binaries.soliditylang.org. Builds work offline and are identical on every machine.
 */
subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async (args: { solcVersion: string }, _hre, runSuper) => {
  if (args.solcVersion !== SOLC_VERSION) return runSuper();
  const compilerPath = require.resolve('solc/soljson.js');
  return { compilerPath, isSolcJs: true, version: args.solcVersion, longVersion: require('solc/package.json').version };
});

/**
 * Networks:
 *  - hardhat:   in-process chain used by `npm test`.
 *  - localhost: `npm run node` (chain id 31337). Its well-known dev accounts are used for deploy.
 *  - A public testnet can be added later, e.g.
 *      sepolia: { url: process.env.SEPOLIA_RPC_URL, accounts: [process.env.DEPLOYER_PRIVATE_KEY] }
 *    Keys must come from the environment, never from this file.
 */
const config: HardhatUserConfig = {
  solidity: {
    version: SOLC_VERSION,
    settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: 'cancun' },
  },
  networks: {
    hardhat: { chainId: 31337 },
    localhost: { url: process.env.LOCAL_RPC_URL ?? 'http://127.0.0.1:8545', chainId: 31337 },
  },
  paths: {
    sources: path.join(__dirname, 'contracts'),
    tests: path.join(__dirname, 'test'),
  },
};

export default config;

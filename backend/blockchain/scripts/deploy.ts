/**
 * Deploys LoanAuditRegistry and authorizes the backend relayer.
 *
 *   npm run node                 # terminal 1: local chain (chain id 31337)
 *   npm run deploy:localhost     # terminal 2
 *
 * Signers come from the Hardhat network config (on localhost: the node's dev accounts).
 * No private key is read or printed here.
 *
 * Environment (all optional):
 *   BLOCKCHAIN_RELAYER_ADDRESS  address the backend signs with. Default on localhost: dev account #1.
 *   BLOCKCHAIN_OWNER_ADDRESS    final owner. Default: the deployer (dev account #0 on localhost).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ethers, network } from 'hardhat';

async function main() {
  const signers = await ethers.getSigners();
  const deployer = signers[0];
  if (!deployer) throw new Error('No deployer account configured for this network');
  const isLocal = network.name === 'localhost' || network.name === 'hardhat';

  const relayer = process.env.BLOCKCHAIN_RELAYER_ADDRESS || (isLocal ? signers[1]?.address : undefined);
  if (!relayer || !ethers.isAddress(relayer)) {
    throw new Error('Set BLOCKCHAIN_RELAYER_ADDRESS to the backend relayer address (required outside localhost)');
  }
  const finalOwner = process.env.BLOCKCHAIN_OWNER_ADDRESS || deployer.address;
  if (!ethers.isAddress(finalOwner)) throw new Error('BLOCKCHAIN_OWNER_ADDRESS is not a valid address');

  const { chainId } = await ethers.provider.getNetwork();
  console.log(`network:  ${network.name} (chain id ${chainId})`);
  console.log(`deployer: ${deployer.address}`);

  const registry = await ethers.deployContract('LoanAuditRegistry', [deployer.address]);
  const deployTx = registry.deploymentTransaction();
  await registry.waitForDeployment();
  const deployReceipt = deployTx ? await deployTx.wait() : null;
  const address = await registry.getAddress();

  const relayerTx = await registry.setRelayer(relayer, true);
  await relayerTx.wait();
  if (!(await registry.isRelayer(relayer))) throw new Error('Relayer authorization did not take effect');

  if (finalOwner.toLowerCase() !== deployer.address.toLowerCase()) {
    await (await registry.transferOwnership(finalOwner)).wait();
  }

  const record = {
    contract: 'LoanAuditRegistry',
    network: network.name,
    chainId: Number(chainId),
    address,
    owner: await registry.owner(),
    relayers: [relayer],
    deployTransactionHash: deployTx?.hash ?? null,
    deployBlockNumber: deployReceipt?.blockNumber ?? null,
    deployedAt: new Date().toISOString(),
  };
  const dir = path.join(__dirname, '..', 'deployments');
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${network.name}.json`);
  writeFileSync(file, JSON.stringify(record, null, 2) + '\n');

  console.log(`contract: ${address}`);
  console.log(`owner:    ${record.owner}`);
  console.log(`relayer:  ${relayer} (authorized)`);
  console.log(`saved:    ${path.relative(process.cwd(), file)}`);
  console.log(`\nSet in backend/api/.env:\n  BLOCKCHAIN_CONTRACT_ADDRESS=${address}\n  BLOCKCHAIN_CHAIN_ID=${chainId}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});

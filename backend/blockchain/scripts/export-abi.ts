/**
 * Copies the compiled ABI to the Node API (backend/api/src/integrations/blockchain/), which loads it at
 * runtime. Run after changing the contract: `npm run export-abi`. A contract test fails if they differ.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const artifact = path.join(__dirname, '..', 'artifacts', 'contracts', 'LoanAuditRegistry.sol', 'LoanAuditRegistry.json');
const target = path.join(__dirname, '..', '..', 'api', 'src', 'integrations', 'blockchain', 'LoanAuditRegistry.abi.json');
const { abi } = JSON.parse(readFileSync(artifact, 'utf8'));
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(abi, null, 2) + '\n');
console.log(`ABI written to ${path.relative(process.cwd(), target)} (${abi.length} entries)`);

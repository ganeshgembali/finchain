# LoanAuditRegistry (Hardhat)

A tamper-evident audit record of UdyamFlow loan applications and lender decisions on an EVM chain.

What it does:
- After the ML assessment, the backend anchors a salted hash of the application snapshot and the requested amount.
- After a lender decides, the backend records the decision (approved or rejected), the approved amount, a salted decision hash and a salted lender identity hash.
- Anyone with the database records and the salt can later recompute the hashes and compare them with the chain. This detects edits made after the fact.

What it does not do:
- It does not hold, move or disburse money. Approval on-chain is a record, not a payment.
- Individual lenders do not sign transactions. The backend's relayer wallet signs every transaction. The backend authenticates the lender (JWT + role) before relaying, and the contract only checks that the sender is an authorized relayer.
- It stores no personal data: no names, PAN, contact details, borrower ids or lender ids.

This is a hackathon prototype on a local chain. The contract is not audited.

## Layout

```
contracts/LoanAuditRegistry.sol   the contract
test/LoanAuditRegistry.test.ts    contract tests (23)
scripts/deploy.ts                 deploy + authorize the relayer, writes deployments/<network>.json
scripts/export-abi.ts             copies the ABI to backend/api/src/integrations/blockchain/
hardhat.config.ts                 Solidity 0.8.28, optimizer 200 runs, chain id 31337
deployments/                      deployment records (*.json are git-ignored)
```

## Contract

| Function | Who | Rules |
| --- | --- | --- |
| `setRelayer(address, bool)` | owner | Emits `RelayerAuthorizationChanged`. The owner is not a relayer unless it authorizes itself. |
| `transferOwnership(address)` | owner | Emits `OwnershipTransferred`. |
| `registerApplication(bytes32 loanReference, bytes32 applicationHash, uint256 requestedAmount)` | relayer | Nonzero reference, hash and amount. Once per loan (`ApplicationAlreadyRegistered`). Emits `LoanAnchored`. |
| `recordDecision(bytes32 loanReference, uint8 decision, uint256 approvedAmount, bytes32 decisionHash, bytes32 lenderIdentityHash)` | relayer | Application must exist. Once per loan (`DecisionAlreadyRecorded`). `1` = APPROVED: `0 < approvedAmount <= requestedAmount`. `2` = REJECTED: `approvedAmount == 0`. Hashes nonzero. Emits `DecisionRecorded`. |
| `getApplication`, `getDecision`, `decisionStatus`, `applicationExists`, `owner`, `isRelayer` | anyone | Views. |

- Amounts are integers in **paise** (1 rupee = 100 paise). The backend converts whole rupees with BigInt, so ₹75,000 is stored as `7500000`. Amounts are public on-chain.
- Errors are custom errors (`NotAuthorizedRelayer`, `ApprovedAmountExceedsRequested`, …). The backend decodes their names into its error messages.
- Timestamps are the block timestamp and are stored with each record.

## Commitments (what the hashes are)

All hashing is in `backend/api/src/integrations/blockchain/blockchain.hash.ts` (ethers v6).

- `loanReference = keccak256("udyamflow:loan:v1:" + loanId)`. It is deterministic, so a retry always targets the same slot. `loanId` is the internal MongoDB id.
- `applicationHash = keccak256(abi.encodePacked("udyamflow:application:v1", salt, canonicalJSON(snapshot)))`.
- `decisionHash = keccak256(abi.encodePacked("udyamflow:decision:v1", salt, canonicalJSON(snapshot)))`, with a different salt.
- `lenderIdentityHash = keccak256(abi.encodePacked("udyamflow:lender-identity:v1", decisionSalt, lenderUserId))`. Salted, so one lender's decisions cannot be linked on-chain.
- Salts are 32 random bytes (`crypto.randomBytes`), one per commitment. They are stored in MongoDB (`loanBlockchainRecords`) and never returned by the API.
- Canonical JSON sorts keys and has no whitespace (`shared/canonical.ts`).

Application snapshot (`udyamflow.application.v1`):
- loanReference, loanNumber
- requestedAmountPaise, tenureMonths, purpose
- CIBIL: score, source, verificationStatus
- Assessment: status, riskAssessmentId, riskScore (default probability), riskBand, modelName, modelVersion, recommendedAmountPaise, assessedAt

For manual-review applications (`NEEDS_REVIEW`, no model result), the risk fields are `null`.

Decision snapshot (`udyamflow.decision.v1`):
- loanReference, applicationHash, decisionId
- decision, requestedAmountPaise, approvedAmountPaise
- decisionNotes, riskAssessmentId, lenderIdentityHash, decidedAt

## Run locally

Requires Node 20+. The compiler comes from the pinned `solc` npm package (no download from binaries.soliditylang.org), so compiling works offline.

```bash
cd backend/blockchain
npm install
npm run compile
npm test                    # 23 contract tests on the in-process Hardhat chain

# terminal 1: local chain on http://127.0.0.1:8545 (chain id 31337). Keep it running.
npm run node

# terminal 2: deploy and authorize the relayer (dev account #1 by default)
npm run deploy:localhost
```

`deploy:localhost` prints the contract address and writes `deployments/localhost.json`. On a fresh node the address is always `0x5FbDB2315678afecb367f032d93F642f64180aa3`. The owner is dev account #0 and the relayer is dev account #1 (`0x70997970C51812dc3A010C7d01b50e0d17dc79C8`).

Optional deploy settings:
- `BLOCKCHAIN_RELAYER_ADDRESS`: the relayer to authorize. Required outside localhost.
- `BLOCKCHAIN_OWNER_ADDRESS`: transfers ownership after the deploy.

Windows CMD is the same, run in two terminals (`cd backend\blockchain`, then `npm run node` / `npm run deploy:localhost`).

The Hardhat node keeps its state in memory. After a restart, deploy again and reset the API's database records for the old chain (or use a fresh database).

## Connect the API

In `backend/api/.env`:

```
BLOCKCHAIN_ENABLED=true
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_CHAIN_ID=31337
BLOCKCHAIN_CONTRACT_ADDRESS=<printed by deploy:localhost>
BLOCKCHAIN_RELAYER_PRIVATE_KEY=<private key of dev account #1, as printed by `npm run node`>
BLOCKCHAIN_OWNER_ADDRESS=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266   # optional check
BLOCKCHAIN_CONFIRMATIONS=1
BLOCKCHAIN_TX_TIMEOUT_MS=60000
```

The Hardhat dev keys are public test keys. Never use them, or any key from this file, on a real network. Never commit a real key.

At startup with `BLOCKCHAIN_ENABLED=true`, the API checks these points and exits with a clear message if one fails:
- The RPC is reachable and reports `BLOCKCHAIN_CHAIN_ID`.
- There is contract code at the address.
- The relayer is authorized on the contract.
- The owner matches `BLOCKCHAIN_OWNER_ADDRESS`, if that is set.

After startup, blockchain problems never stop the API: they are recorded per loan as `FAILED` and can be retried.

With `BLOCKCHAIN_ENABLED=false` (the default), the API makes no RPC calls. Every blockchain status reads `DISABLED` and the lending flow is unchanged.

After changing the contract, run `npm run export-abi` so the API uses the new ABI. A contract test fails if the API's ABI file is stale.

## How the API uses it

- **Anchor:** exactly once, when the assessment moves the loan to `PENDING_LENDER_DECISION` (automatic after `POST /loans`, or `POST /loans/:id/assess`). Never on GET requests, lists or dashboards.
- **Decision:** after `PATCH /lender/applications/:loanId/decision` has saved the decision in MongoDB. The database decision stands even if the chain is down. If the application was never anchored, the API anchors it first.
- **Statuses:** each operation (application and decision) has its own status:
  - `NOT_CONFIGURED`: nothing sent yet.
  - `PENDING`: transaction in flight.
  - `CONFIRMED`: mined with `BLOCKCHAIN_CONFIRMATIONS` confirmations.
  - `FAILED`: see `error.code`, e.g. `RPC_UNAVAILABLE`, `TX_TIMEOUT`, `CONTRACT_REVERT`, `APPLICATION_NOT_ANCHORED`.
  - `DISABLED`: the integration is off.
- **Order of each attempt:**
  1. Claim the operation in MongoDB (compare-and-set, so concurrent requests send once).
  2. Read the contract.
  3. Preflight with `eth_call`.
  4. Send, and save the transaction hash.
  5. Wait for the receipt.
  6. On a timeout or error, read the contract again. A transaction that landed is adopted, not sent twice.
- **Retry:** `POST /api/v1/loans/:loanId/blockchain/retry` (owner borrower, a lender who can see the loan, admin). It reuses the stored commitment and reads the contract first.
- **Verify:** `GET /api/v1/loans/:loanId/blockchain` rebuilds the snapshot from the current database records, recomputes the hash with the stored salt and compares it with the contract. The result is `VERIFIED`, `MISMATCH`, `NOT_ANCHORED`, `PENDING` or `FAILED`. It is read-only.

Request and response examples are in [`docs/FRONTEND_API_CONTRACT.md`](../../docs/FRONTEND_API_CONTRACT.md).

## Security notes and limitations

- **Relayer key:** whoever holds it can write records. Keep it in the environment or a vault, never in code or logs. The API never logs it, and RPC URLs are stripped from stored error messages.
- **Owner:** the owner can add or remove relayers. On a shared network, use a separate owner key (or a multisig) from the relayer key.
- **Trust model:** the contract trusts the backend to say which lender decided. It proves that the records have not changed since they were written, not that the backend was honest when writing them.
- **Public data:** amounts, timestamps and the number of loans are visible to anyone who can read the chain. The salts keep the snapshots unguessable.
- **One relayer, local chain only:** there is no gas price management, multi-relayer nonce coordination or chain reorganization handling beyond `BLOCKCHAIN_CONFIRMATIONS`.

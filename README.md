# UDYAMFLOW

AI-powered, blockchain-based smart lending and financial trust platform.

**Status: backend lending flow complete (registration with role profiles → loan application → automatic ML risk assessment → lender approve/reduce/reject).** Implemented: health, authentication, role-based access, Ed25519-signed demo identity credentials, borrower profiles, loan products, loan submission/listing/retrieval, borrower and lender dashboards, the loan state machine, and an ML risk service (Logistic Regression vs Random Forest, SHAP explanations) called by `POST /loans/{loanId}/assess`, and an optional blockchain audit trail (the `LoanAuditRegistry` contract records salted hashes of each application and lender decision; see [Blockchain audit trail](#blockchain-audit-trail)). All other endpoints are documented in the OpenAPI contract as *planned* and return 404. Disbursement/tranches, repayments and IPFS are not built yet. OTP is handled by the frontend; there are no backend OTP routes.

This is a hackathon prototype using synthetic data only. It is not audited and must not be used for real lending.

## Repository layout

```
backend/api/         Express + TypeScript backend API
backend/ml/          Python FastAPI ML risk service (see backend/ml/README.md)
backend/blockchain/  LoanAuditRegistry Solidity contract + Hardhat (see backend/blockchain/README.md)
frontend/            Next.js frontend (built independently, empty for now)
docs/api-spec.yaml  OpenAPI 3.1 contract (shared by backend and frontend)
```

## Architecture

Modular monolith. `backend/api/src`:

| Folder | Purpose |
| --- | --- |
| `config/` | Environment validation (Zod), OpenAPI loader |
| `database/` | Mongoose connection and ping |
| `middleware/` | Request ID, validation, rate limit, error handler |
| `modules/` | Business modules, each with `routes/ controller/ service/ model/ validation/ types/` (create only the folders a module needs). `health` is the first module. |
| `integrations/` | Adapters for the ML service, IPFS and the blockchain |
| `shared/`, `utils/`, `types/` | Errors, response helpers, logger, type augmentations |

Every response uses one envelope:

```json
{ "success": true,  "data": {}, "requestId": "..." }
{ "success": false, "error": { "code": "NOT_FOUND", "message": "...", "details": null }, "requestId": "..." }
```

Optional local MongoDB: `docker compose up -d mongo` (root `docker-compose.yml`).

Stack: Node.js 20+ (tested on 24), Express 5, TypeScript (strict), MongoDB/Mongoose, Zod, JWT, Helmet, CORS, express-rate-limit, Pino, Swagger UI, Vitest, Supertest.

Backend and frontend are independent: each has its own dependencies, scripts and `.env`. The only shared artifact is the API contract in `docs/`.

## Backend setup

```bash
cd backend/api
npm install
cp .env.example .env     # then fill in the values below
npm run dev              # http://localhost:5000
```

| Command | Description |
| --- | --- |
| `npm run dev` | Start with auto-reload (tsx) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled build |
| `npm test` | Run tests (no database needed) |
| `npm run typecheck` | Type-check source and tests |

URLs:

- API base: `http://localhost:5000/api/v1`
- Liveness: `GET /api/v1/health`
- Readiness: `GET /api/v1/health/ready` (503 if MongoDB is down or the server is shutting down)
- Swagger UI: `http://localhost:5000/api/v1/docs`
- Raw spec: `http://localhost:5000/api/v1/openapi.json`, source in [`docs/api-spec.yaml`](docs/api-spec.yaml)

## Environment variables

Validated at startup. The process exits with a list of invalid variable names (never their values) if validation fails. `.env` is git-ignored; never commit it.

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | no | `development` | `development`, `test`, `production` |
| `PORT` | no | `5000` | |
| `API_PREFIX` | no | `/api/v1` | Must start with `/` |
| `MONGODB_URI` | **yes** | | `mongodb://` or `mongodb+srv://` |
| `JWT_ACCESS_SECRET` | **yes** | | At least 32 chars |
| `JWT_REFRESH_SECRET` | **yes** | | At least 32 chars, different from the access secret |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | no | `15m` / `7d` | Units `s`, `m`, `h`, `d` |
| `REFRESH_COOKIE_SAMESITE` | no | `lax` | `none` forces the `Secure` flag |
| `AUTH_RATE_LIMIT_MAX` | no | `20` | Per IP per 15 min on credential endpoints |
| `IDENTITY_SIGNING_KEY` | **yes** | | Base64 32-byte Ed25519 seed. `npm run keys:generate` |
| `IDENTITY_KEY_ID`, `IDENTITY_ISSUER`, `IDENTITY_CREDENTIAL_TTL` | no | `udyamflow-identity-key-v1`, demo issuer, `365d` | |
| `ML_SERVICE_TOKEN` | for risk assessment | | Shared secret with the ML service (min 16 chars). Unset: `/assess` returns 503 |
| `ML_TIMEOUT_MS` | no | `5000` | Timeout for ML calls |
| `SEED_DEMO_PASSWORD` | seed only | | Used by `npm run seed:demo` |
| `FRONTEND_ORIGIN` | no | `http://localhost:3000` | Comma-separated CORS origins |
| `ML_SERVICE_URL` | no | `http://localhost:8001` | |
| `IPFS_API_URL`, `IPFS_GATEWAY_URL` | no | | URLs; empty means unset |
| `BLOCKCHAIN_ENABLED` | no | `false` | `true` turns on the audit trail; the variables below are then validated and checked against the chain at startup |
| `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_CHAIN_ID`, `BLOCKCHAIN_CONTRACT_ADDRESS`, `BLOCKCHAIN_RELAYER_PRIVATE_KEY` | when enabled | | Local: `http://127.0.0.1:8545`, `31337`, the address printed by the deploy, the relayer's key (`0x` + 64 hex; never commit it) |
| `BLOCKCHAIN_OWNER_ADDRESS` | no | | If set, startup fails when the contract owner differs |
| `BLOCKCHAIN_CONFIRMATIONS`, `BLOCKCHAIN_TX_TIMEOUT_MS` | no | `1`, `60000` | |
| `CONTRACT_ADDRESS` | no | | Legacy and unused; use `BLOCKCHAIN_CONTRACT_ADDRESS` |
| `LOG_LEVEL`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `TRUST_PROXY` | no | `info`, `60000`, `100`, `false` | Set `TRUST_PROXY=true` behind a reverse proxy |

Generate secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## MongoDB setup

**Local**

```bash
docker run -d --name udyamflow-mongo -p 27017:27017 -v udyamflow-mongo:/data/db mongo:7
# .env
MONGODB_URI=mongodb://127.0.0.1:27017/udyamflow
```

Or install MongoDB Community Edition and run `mongod`.

**MongoDB Atlas**

1. Create a free cluster at <https://cloud.mongodb.com>.
2. Database Access: create a user with read/write on the `udyamflow` database.
3. Network Access: allow your IP (avoid `0.0.0.0/0` outside throwaway tests).
4. Connect > Drivers: copy the connection string and set it in `.env`:
   ```
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/udyamflow?retryWrites=true&w=majority
   ```
   URL-encode special characters in the password.

Verify: `curl http://localhost:5000/api/v1/health/ready` should report `"database":"up"`.

## Authentication (for frontend developers)

- `POST /auth/login` or `/auth/register` returns `data.accessToken` (JWT, 15 min). Send `Authorization: Bearer <token>`. Keep it in memory, not `localStorage`.
- The refresh token is an HttpOnly cookie (`udyamflow_refresh`, path `/api/v1/auth`). Call `/auth/refresh` and `/auth/logout` with `fetch(..., { credentials: 'include' })`. Each refresh rotates the cookie; reusing an old one revokes the session.
- Roles: `BORROWER`, `LENDER`, `ADMIN`, `AUDITOR`. Public registration allows only `BORROWER` and `LENDER`. The server always takes the role from the database, never from the request or token.
- Five consecutive failed logins lock an account for 15 minutes. Credential endpoints have their own rate limit.
- Errors use the standard envelope. Example codes: `VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `EMAIL_TAKEN`, `ACCOUNT_DISABLED`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`.

```bash
curl -i -X POST http://localhost:5000/api/v1/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"asha@example.test","password":"Str0ng-Test-Pass1","name":"Asha Demo","role":"BORROWER"}'
curl http://localhost:5000/api/v1/identity/credential -H "Authorization: Bearer $TOKEN"
```

## Digital identity

Each user receives a demo credential at registration (`GET /identity/credential`). Claims (type, version, id, issuer, subject, subjectRole, issuedAt, expiresAt, keyId) are serialized as canonical JSON (sorted keys, no whitespace) and signed with Ed25519. The private key is derived from `IDENTITY_SIGNING_KEY` and never leaves the server. `POST /identity/verify` (AUDITOR/ADMIN) checks signature, key, expiry, revocation, match with the issued record and the subject's current role/status, and returns the public key and payload SHA-256 as proof.

The format is a UDYAMFLOW demo format, not a W3C Verifiable Credential. No Aadhaar, PAN or real personal data is collected.

Key rotation: issue new credentials under a new `IDENTITY_KEY_ID` and seed; credentials carry their `keyId`, and retired public keys can be registered in the keyring so older credentials still verify.

## Frontend API contract

[`docs/FRONTEND_API_CONTRACT.md`](docs/FRONTEND_API_CONTRACT.md) documents every implemented route with real request/response examples captured from a live run. The full schema is `docs/api-spec.yaml`.

End-to-end flow:

1. `POST /auth/register`: a BORROWER registers with a business profile; a LENDER registers with `institutionName`.
2. `POST /loans`: the application is saved, then assessed automatically by the ML service. It becomes `PENDING_LENDER_DECISION`. If the ML call fails it stays `SUBMITTED` with `assessmentStatus: FAILED`, and a lender can retry with `POST /loans/{id}/assess`.
3. `GET /lender/applications`: the lender queue, with business details, the financial snapshot, CIBIL (borrower-provided, unverified, not an ML feature), the risk result with SHAP factors, and a recommendation.
4. `PATCH /lender/applications/{id}/decision`: approve the full amount or a lower one, or reject. Only one decision per loan is allowed.

## Borrowers, products and loans

| Endpoint | Roles | Notes |
| --- | --- | --- |
| `GET/PUT /borrower/profile` | BORROWER | Profile is created at registration; PUT is a partial update of business/financial fields (protected fields rejected). PAN/GSTIN masked in responses. |
| `GET /borrower/dashboard` | BORROWER | Aggregated from stored loans |
| `GET /loan-products`, `GET /loan-products/:productId` | any signed-in user | Non-admins see ACTIVE products only |
| `POST /loan-products`, `PATCH /loan-products/:productId` | ADMIN | `productId` is a unique code such as `EDU-LOAN` |
| `POST /loans` | BORROWER | Body: `productId`, `requestedAmount`, `purpose`, `tenureMonths`, optional `cibilScore`. Financials are snapshotted from the profile; risk assessment runs automatically. |
| `GET /loans`, `GET /loans/:loanId` | all roles, scoped | Borrower: own. Lender: assigned to them, or unassigned and open (SUBMITTED, ASSESSED, PENDING_LENDER_DECISION). Admin and auditor: all, read-only. Others' loans return 404. |
| `GET /lender/applications`, `GET /lender/dashboard` | LENDER, ADMIN | Review details included; PAN masked |
| `PATCH /lender/applications/:loanId/decision` | LENDER, ADMIN | `APPROVE` + `approvedAmount` ≤ requested, or `REJECT`; `decisionNotes` required |

List endpoints accept `page`, `limit` (max 100), `status`, `productId`, `from`, `to`, `sortBy` (`applicationDate`, `requestedAmount`, `status`, `loanNumber`) and `order`. Unknown parameters are rejected. Responses carry `meta: { page, limit, total, totalPages }`.

Loan status is changed only by backend code through the state machine in `modules/loans/types/loanStateMachine.ts`. No HTTP endpoint sets it. Amounts are whole INR.

### Concurrency and transactions

Status changes use an atomic compare-and-set (`findOneAndUpdate` filtered on the current status and optionally on `__v`), and every change increments `__v`. Loan numbers (`UF-YYYYMMDD-XXXXXXXX`) are unique-indexed and regenerated on collision. No multi-document transactions are used. They need a MongoDB replica set (Atlas always has one; a standalone `mongod` does not). Add them only after confirming replica-set support.

## AI risk assessment

`POST /loans/{loanId}/assess` (LENDER, ADMIN) sends the loan's stored inputs to the Python ML service, stores the prediction with its SHAP explanation, and moves the loan to `PENDING_LENDER_DECISION`. `GET /loans/{loanId}/risk` returns it. The model gives an estimate only; a lender decides. Setup, methodology and the actual metrics are in [`backend/ml/README.md`](backend/ml/README.md) and [`docs/ml-model-report.md`](docs/ml-model-report.md).

```bash
cd backend/ml && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python -m app.training.train
ML_SERVICE_TOKEN=<secret> uvicorn app.main:app --host 127.0.0.1 --port 8001
# backend/api/.env: ML_SERVICE_URL=http://127.0.0.1:8001 and the same ML_SERVICE_TOKEN
```

## Blockchain audit trail

`backend/blockchain` contains `LoanAuditRegistry.sol`, a Hardhat project, 23 contract tests and a deploy script. The API's relayer wallet writes to it through ethers v6 (`src/integrations/blockchain/`):

- **After assessment:** when a loan reaches `PENDING_LENDER_DECISION`, the API anchors it once. The record holds a salted keccak256 hash of an application snapshot (amount, tenure, purpose, CIBIL, model result; no personal data) and the requested amount in paise.
- **After a lender decision:** the decision is saved in MongoDB first. Then the API records APPROVED or REJECTED, the approved amount in paise, a salted decision hash and a salted lender identity hash.
- **If the chain fails:** the loan and decision still go through. The operation is marked `FAILED` and can be retried.
- `GET /api/v1/loans/{loanId}/blockchain` returns the status. It also verifies the record by recomputing the hash from the current database records and comparing it with the contract.
- `POST /api/v1/loans/{loanId}/blockchain/retry` retries a failed anchor or decision. It reads the contract first, so nothing is recorded twice.

The contract does not move or hold funds. Lenders do not sign transactions: the backend authenticates the lender and its relayer signs. With `BLOCKCHAIN_ENABLED=false` (the default) no RPC call is made, statuses read `DISABLED`, and the flow is unchanged.

Setup, hashing scheme and limitations: [`backend/blockchain/README.md`](backend/blockchain/README.md). API examples: [`docs/FRONTEND_API_CONTRACT.md`](docs/FRONTEND_API_CONTRACT.md#blockchain-audit-trail).

## Running the backend (Windows CMD)

Three backend terminals, in this order. The frontend is started separately by the frontend team; it should use `http://localhost:3000` (not `127.0.0.1`) so the refresh cookie set by `localhost:5000` is same-site.

**1. MongoDB** (Docker, from the repo root; or start your local MongoDB service instead)

```bat
docker compose up -d mongo
```

Set `MONGODB_URI` in `backend\api\.env` to match your port mapping, for example `mongodb://127.0.0.1:27018/udyamflow` if you map 27018.

**2. ML service** (port 8001)

```bat
cd backend\ml
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
python -m app.training.train
if not exist .env copy .env.example .env
rem edit .env: set ML_SERVICE_TOKEN (16+ characters)
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

**Optional: local blockchain** (two more terminals; skip it to keep `BLOCKCHAIN_ENABLED=false`)

```bat
cd backend\blockchain
npm install
npm run node
rem second terminal, same folder:
npm run deploy:localhost
```

Then, in `backend\api\.env`, set:
- `BLOCKCHAIN_ENABLED=true`
- `BLOCKCHAIN_CONTRACT_ADDRESS` to the printed address
- `BLOCKCHAIN_RELAYER_PRIVATE_KEY` to the key of account #1 that `npm run node` printed

The other `BLOCKCHAIN_*` defaults in `.env.example` fit the local node. Redeploy after restarting the node, because it keeps no state.

**3. Express API** (port 5000)

```bat
cd backend\api
npm install
if not exist .env copy .env.example .env
rem edit .env: MONGODB_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, IDENTITY_SIGNING_KEY (npm run keys:generate),
rem           ML_SERVICE_URL=http://127.0.0.1:8001 and the SAME ML_SERVICE_TOKEN as backend\ml\.env
set "SEED_DEMO_PASSWORD=Demo-Pass-12345"
npm run seed:demo
npm run dev
```

For a live demo with many sign-ins, consider `AUTH_RATE_LIMIT_MAX=100` in `backend\api\.env` (default 20 per 15 minutes per IP).

## Demo accounts

```bash
cd backend/api
SEED_DEMO_PASSWORD='choose-a-password-1' npm run seed:demo
```

Creates `borrower@` (with a synthetic business profile), `lender@` (with an institution profile), `admin@` and `auditor@demo.udyamflow.test` with the password you set, plus four demo loan products: `EDU-LOAN`, `SMALL-BIZ`, `MICRO-ENT` and `EMERGENCY` (idempotent; refuses to run with `NODE_ENV=production`). Admin and auditor accounts exist only through this script.

## Testing

There are two separate suites.

**Unit and API tests** (`npm test`, 394 tests): fully offline, no database and no blockchain node. They use in-memory repositories (`tests/support/memoryRepositories.ts`), so they exercise services, middleware, validation and routes but **not** the Mongoose repositories. `tests/models.test.ts` checks schemas and indexes without connecting. `tests/openapiSync.test.ts` fails if `docs/api-spec.yaml` and the routes disagree. `tests/blockchain.test.ts` runs the anchor, decision, retry and verification flows against an in-memory fake of the contract (`tests/support/fakeBlockchain.ts`) that applies the same rules and can simulate outages, timeouts and reverts.

**MongoDB integration tests** (`npm run test:integration`): real Mongoose repositories against a real server, in `tests/integration/`. They run only when `MONGODB_TEST_URI` is set (otherwise they are skipped). They never read `MONGODB_URI`. Each run creates a throwaway database named `udyamflow_it_<random>` on that server and drops it afterwards, so use a disposable server.

```bash
docker compose up -d mongo
MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm run test:integration
```

They cover unique and declared indexes, duplicate `loanNumber`/email/`productId`, concurrent profile upserts, optimistic concurrency (`__v`, `VersionError`), concurrent atomic status transitions, list filters/sorting/pagination, aggregation, the blockchain record compare-and-set claims, and an API flow on real MongoDB.

`MONGODB_TEST_COMPAT=ferretdb` exists only for local runs against FerretDB (a MongoDB-compatible server). It tolerates the missing TTL index and skips the concurrency and amount-sum checks, because FerretDB 1.24 is not atomic under concurrent updates and mis-sums a `$group` with two `$sum`s. Do not use it with real MongoDB.

**ML service tests:** `cd backend/ml && pytest` (119 tests).

**Contract tests:** `cd backend/blockchain && npm test` (23 tests on Hardhat's in-process chain, including a check that the API's ABI copy matches the compiled contract).

## Future integration

- **Next.js** (`frontend/`, `http://localhost:3000`): already allowed by CORS; use the OpenAPI spec as the contract.
- **FastAPI ML** (`backend/ml`, port 8001): implemented; reached through `ML_SERVICE_URL` with `ML_SERVICE_TOKEN`.
- **Hardhat** (`backend/blockchain`): implemented; reached through the `BLOCKCHAIN_*` variables when `BLOCKCHAIN_ENABLED=true`.
- **IPFS**: planned; `IPFS_API_URL`, `IPFS_GATEWAY_URL`.

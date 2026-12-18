# UDYAMFLOW

AI-powered, blockchain-based smart lending and financial trust platform.

**Status: Milestone 2 (authentication and digital identity).** Implemented: health, authentication, role-based access and Ed25519-signed demo identity credentials. All other endpoints are documented in the OpenAPI contract as *planned* and return 404. ML, smart contracts, IPFS, audit chain and lending workflow are not built yet.

This is a hackathon prototype using synthetic data only. It is not audited and must not be used for real lending.

## Repository layout

```
backend/api/         Express + TypeScript backend API
backend/ml/          Python FastAPI ML service (placeholder)
backend/blockchain/  Hardhat smart contracts (placeholder)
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
| `SEED_DEMO_PASSWORD` | seed only | | Used by `npm run seed:demo` |
| `FRONTEND_ORIGIN` | no | `http://localhost:3000` | Comma-separated CORS origins |
| `ML_SERVICE_URL` | no | `http://localhost:8001` | |
| `IPFS_API_URL`, `IPFS_GATEWAY_URL`, `BLOCKCHAIN_RPC_URL` | no | | URLs; empty means unset |
| `CONTRACT_ADDRESS` | no | | `0x` + 40 hex chars |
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

## Demo accounts

```bash
cd backend/api
SEED_DEMO_PASSWORD='choose-a-password-1' npm run seed:demo
```

Creates `borrower@`, `lender@`, `admin@` and `auditor@demo.udyamflow.test` with the password you set (idempotent; refuses to run with `NODE_ENV=production`). Admin and auditor accounts exist only through this script.

## Testing

`npm test` runs entirely offline (unit and API tests, 115 at Milestone 2).

- API tests use in-memory repositories (`tests/support/memoryRepositories.ts`), so they exercise services, middleware and routes but **not** the Mongoose repositories or a real MongoDB.
- `tests/models.test.ts` validates schemas and indexes without a database.
- `tests/openapiSync.test.ts` fails if `docs/api-spec.yaml` lists an implemented operation that is not routed, or a planned one that already is.
- Mongo-backed behaviour (unique indexes, TTL, atomic updates) has not yet been verified against a live MongoDB. Run the seed script and the curl examples above against your database to check it.

## Future integration

- **Next.js** (`frontend/`, `http://localhost:3000`): already allowed by CORS; use the OpenAPI spec as the contract.
- **FastAPI ML** (`backend/ml`, port 8001): reached through `ML_SERVICE_URL`.
- **Hardhat** (`backend/blockchain`) and **IPFS**: reached through `BLOCKCHAIN_RPC_URL`, `CONTRACT_ADDRESS`, `IPFS_API_URL`, `IPFS_GATEWAY_URL`.

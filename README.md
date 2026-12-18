# UDYAMFLOW

AI-powered, blockchain-based smart lending and financial trust platform.

**Status: Milestone 1 (backend foundation).** Only the health endpoints are operational. All other endpoints are documented in the OpenAPI contract as *planned*.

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

## Testing

`npm test` runs entirely offline. Tests inject a fake database ping, so no MongoDB is needed.

## Future integration

- **Next.js** (`frontend/`, `http://localhost:3000`): already allowed by CORS; use the OpenAPI spec as the contract.
- **FastAPI ML** (`backend/ml`, port 8001): reached through `ML_SERVICE_URL`.
- **Hardhat** (`backend/blockchain`) and **IPFS**: reached through `BLOCKCHAIN_RPC_URL`, `CONTRACT_ADDRESS`, `IPFS_API_URL`, `IPFS_GATEWAY_URL`.

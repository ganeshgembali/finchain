# UdyamFlow frontend

UdyamFlow is a Next.js frontend for an AI-assisted, blockchain-audited progressive lending workflow.

## Local setup

1. Copy `.env.local.example` to `.env.local`.
2. Set `API_INTERNAL_BASE_URL` to the backend API base address reachable from the Next.js server. For a local backend, use `http://localhost:5000/api/v1`.
3. Keep `NEXT_PUBLIC_ENABLE_DEMO_AUTH=false` for real backend authentication.
4. Install dependencies with `npm install` and start the frontend with `npm run dev`.
5. Open `http://localhost:3000`.

All contract API calls use same-origin Next.js proxy routes under `/api/v1`. The server-side proxy forwards bearer-authenticated resource requests to the backend. Authentication requests use a dedicated proxy that preserves the backend's HttpOnly refresh cookie on the frontend origin, so a browser refresh can restore the session. In a container deployment, set `API_INTERNAL_BASE_URL` to the backend service name/address visible from the Next.js container, not a browser-only hostname.

## Backend contract and supported scope

See [FRONTEND_BACKEND_CONTRACT.md](./FRONTEND_BACKEND_CONTRACT.md) for the API endpoints and request payloads. The lender workspace supports live portfolio metrics, paginated application review, assessment detail, and human approve/reject decisions. Disbursement, tranche execution, repayments, document/IPFS storage, admin user directory, and admin activity feed are intentionally marked unavailable because the supplied backend contract has no such endpoints.

## Authentication and verification

See [AUTH_SETUP.md](./AUTH_SETUP.md) for email/SMS provider setup and [AUTH_VERIFICATION_INTEGRATION.md](./AUTH_VERIFICATION_INTEGRATION.md) for the distinction between browser-side OTP/format checks and authoritative verification. Do not enable local demo authentication in production; demo sessions cannot call protected backend APIs.

## Commands

```bash
npm run dev
npm run lint
npm run build
```

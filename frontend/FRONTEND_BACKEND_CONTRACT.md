# UdyamFlow frontend ↔ backend integration

This frontend is aligned to the backend contract supplied for the hackathon build.

## Configuration

Set `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
API_INTERNAL_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_ENABLE_DEMO_AUTH=false
```

All frontend API traffic uses a same-origin Next.js proxy under `/api/v1`, so browser requests do not depend on backend CORS configuration or API host/port cookie scope. `API_INTERNAL_BASE_URL` is the server-only backend address used by the proxy and must be reachable from the Next.js server/container. `NEXT_PUBLIC_API_BASE_URL` remains as a backwards-compatible fallback for the proxy; prefer `API_INTERNAL_BASE_URL`. In local development both can point to `http://localhost:5000/api/v1`.

Use `NEXT_PUBLIC_ENABLE_DEMO_AUTH=true` only when intentionally testing local demo accounts. Local demo sessions cannot call protected backend APIs.

## Authentication

The frontend calls:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

Registration is allow-listed in `src/lib/auth/client.ts`. The request serializer sends only fields defined by the backend contract. It does not send `verificationEvidence`, `bankAccount`, provider payloads, provider metadata, or other unknown fields.

Borrower registration sends the required business profile fields (`businessName`, `businessType`, `monthlyRevenue`, `monthlyBusinessExpenses`, `existingMonthlyEmi`) and optional profile/identity fields only when populated. Business type values use the backend enum: `PROPRIETORSHIP`, `PARTNERSHIP`, `PRIVATE_LIMITED`, `LLP`, `PUBLIC_LIMITED`, `OTHER`.

Email and mobile OTP delivery remain frontend-managed through the existing Next.js EmailJS/2Factor proxy routes. The optional `emailVerificationToken` and `mobileVerificationToken` are sent only as the contract permits; the backend explicitly ignores them and does not mark either contact as verified.

The backend returns an access token and user in `data`, and sets the refresh token as an HttpOnly cookie. Login, registration, refresh, logout and `/auth/me` pass through the dedicated same-origin Next.js route at `/api/v1/auth/*`. Protected resource calls also pass through the same-origin `/api/v1/*` proxy, which forwards the bearer token to the backend. The auth proxy forwards the HttpOnly cookie to the backend and relays `Set-Cookie` back to the browser on the frontend origin. This avoids browser cookie scope/CORS differences between frontend and API hosts or ports. The frontend keeps the access token in memory and never reads the refresh cookie from JavaScript. A transient network/5xx failure during restoration presents a retry screen rather than immediately clearing the session; only a rejected/expired refresh session is treated as signed out.

## Borrower API calls

- `GET /borrower/profile` — loads the saved profile for the new-loan workflow and identity/profile screen.
- `PUT /borrower/profile` — updates only allow-listed borrower profile fields. The frontend omits user IDs, role/status fields, verification flags and risk outputs.
- `GET /borrower/dashboard` — populates the borrower overview.
- `GET /loan-products` — loads selectable active products and product-specific amount/tenure limits.
- `POST /loans` — submits a loan application using only:
  - `productId`
  - `requestedAmount` (whole INR integer)
  - `tenureMonths`
  - `purpose` (combined purpose category and user explanation)
  - optional `cibilScore` (integer 300–900)
- `GET /loans` — loads the caller's loan applications.
- `GET /loans/:loanId` — loads a selected loan.
- `GET /loans/:loanId/risk` — loads the stored risk assessment.
- `GET /loans/:loanId/blockchain` — reads the audit/verification status.
- `POST /loans/:loanId/blockchain/retry` — retries an eligible blockchain anchor; never called on page load.

Monthly business revenue, expenses and existing EMI are not submitted again with `POST /loans`; the backend copies them from the saved borrower profile snapshot and derives the cash-flow proxy itself.

CIBIL is optional borrower-provided data. If supplied, it is sent as `cibilScore` and remains `BORROWER_PROVIDED` / `UNVERIFIED`. The frontend does not call CIBIL, does not claim to retrieve a bureau report, and the current ML feature vector does not use the score.

The backend automatically assesses the loan when `POST /loans` succeeds. The frontend does not call `/assess` during normal submission. It displays the returned `assessmentStatus`, risk summary, recommendation and blockchain status when present.

## Lender API calls

- `GET /lender/dashboard` — populates lender summary metrics.
- `GET /lender/applications` — loads the lender's visible application queue.
- `PATCH /lender/applications/:loanId/decision` — records `APPROVE` or `REJECT` with required `decisionNotes`. `APPROVE` includes a positive whole-INR `approvedAmount` no greater than the requested amount. `REJECT` does not send `approvedAmount`.

Approving a loan records a decision only. No disbursement is performed by this backend.

## Admin API calls

- `GET /loans` — admin-scoped platform loan list.

The supplied contract does not define admin user/activity endpoints, disbursement APIs, repayment APIs, or document/IPFS APIs. Borrower document organisation therefore uses browser IndexedDB for file storage; those files are not uploaded to the lender or backend. The repayment planner calculates an editable EMI estimate and stores a personal payment checklist in browser storage; it does not execute or confirm bank payments. The financial passport exports a client-side profile snapshot and is not a verified or shareable credential. No disbursement or repayment API calls are made. The auditor view reads the role-scoped `GET /loans` list; auditor blockchain-detail access is not attempted because the contract returns 403 for that role.

## StampMitra sandbox checks

PAN, GSTIN and bank-account sandbox checks continue to run through their existing Next.js routes. Their synthetic sandbox responses are used to guide the registration UI. The current registration API contract has no bank-account or verification-evidence fields, so the frontend deliberately does not submit bank-account values, StampMitra references, or verification status flags in the registration payload. PAN and GSTIN values are optional and are included only when provided. If the user chooses to enter them, the UI requires the sandbox check before allowing registration. Bank details can be tested in the sandbox but are not persisted through the supplied API because there is no bank-account field.

## Error handling

The API client preserves HTTP status, backend error code, field-level validation details, and request ID. A `400 VALIDATION_ERROR` should be resolved by aligning the submitted object to the contract; a `409` duplicate/conflict should be surfaced to the user; `422` product/business-rule errors should be displayed without retrying blindly.

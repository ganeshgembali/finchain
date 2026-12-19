# Borrower workspace

The borrower area is a single responsive workspace with the following sections:

- Overview: business cash-flow summary, application counts and recent funding activity.
- Applications: searchable, filterable application history and details links.
- Loan portfolio: application details, risk explanation, CIBIL provenance and blockchain audit status.
- Business profile: editable business and financial fields, persisted through `PUT /borrower/profile` when available.
- Document vault: PDF/JPG/PNG file storage in browser IndexedDB, with preview, download and delete actions.
- Repayment planner: editable interest-rate assumptions, EMI estimates, an amortisation schedule and a personal payment checklist.
- Financial Trust Passport: profile and application summary with copy and JSON export actions.

## Data behaviour

The workspace first loads saved borrower state from browser storage. When a backend borrower session is active, supported profile, dashboard and loan endpoints are queried and returned data takes precedence. When the endpoints return no records or cannot be reached, the workspace remains usable with its included starter portfolio. New applications and profile changes are stored in browser storage as a fallback; the frontend still submits the exact supported API payload whenever the backend is available.

The document vault uses IndexedDB and keeps the original files on the current browser/device. The repayment planner is a personal estimate and checklist, not a payment rail. The exported financial passport is a profile snapshot, not a bureau report or verified credential.

## API requests

The API proxy forwards request-scoped calls to the configured backend and applies `no-store` caching to prevent account and application data from being cached.

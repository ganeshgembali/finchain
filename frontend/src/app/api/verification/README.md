# StampMitra sandbox verification routes

The registration page calls these same-origin Next.js routes from client-side button handlers:

- `POST /api/verification/pan` with `{ "pan": "SNDBX0001F", "name": "Rahul Kumar" }`
- `POST /api/verification/gstin` with `{ "gstin": "07SNDBX0001F1ZS", "businessName": "Sandbox Traders" }`
- `POST /api/verification/bank-account` with `{ "accountNumber": "900000000001", "ifsc": "SNDB0000001", "name": "Ravi Kumar", "phone": "9876543210" }`

Each route validates the input, forwards the request to StampMitra, and returns the actual sandbox response. The API key is read server-side from `STAMPMITRA_API_KEY` and is deliberately required to start with `sk_test_`; live keys are rejected by this demo integration.

## Configure

Set this in `frontend/.env.local` and restart Next.js:

```env
STAMPMITRA_API_KEY=sk_test_your_sandbox_key
```

The key must have all three scopes:

- `verification.pan.read`
- `verification.gstin.read`
- `verification.bank-account.read`

## UI behaviour

- PAN: registration is blocked unless the sandbox returns `valid: true` and no explicit name mismatch.
- GSTIN: optional; if entered, registration is blocked until the sandbox returns a valid, non-cancelled result.
- Bank account: optional at signup; if entered, both account number and IFSC are required. Registration is blocked unless the account is valid and `nameMatchResult` is `GOOD_MATCH`; other matches are sent to review.

The sandbox uses synthetic sample data. A passing sandbox response demonstrates API integration and response handling, not the real person's identity or a real account at a bank. StampMitra does not provide Aadhaar verification.

No `runtime` or `dynamic` segment configuration is used in these Route Handlers. They use the default Next.js Route Handler runtime and standard `Request` / `Response` APIs.

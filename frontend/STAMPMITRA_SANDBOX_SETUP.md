# UdyamFlow — StampMitra sandbox setup

1. Create a sandbox account at https://developer.stampmitra.in/ and copy the `sk_test_...` key once.
2. In the developer dashboard, make sure the key includes all required scopes:
   - `verification.pan.read`
   - `verification.gstin.read`
   - `verification.bank-account.read`
3. Add `STAMPMITRA_API_KEY=sk_test_...` to `frontend/.env.local` (no `NEXT_PUBLIC_` prefix).
4. Restart Next.js: stop the running dev process and run `npm run dev` again.
5. Open `/register` and test the PAN, GSTIN and bank-account verification buttons.

The UI calls same-origin `/api/verification/*` routes. Those routes call `https://api-b2b.stampmitra.in/v1/verify/*` from the Next.js server, avoiding browser CORS and following StampMitra's rule that API keys must not be embedded in browser JavaScript.

## Documented sample requests

PAN (documented sandbox fixtures):

```json
{ "pan": "SNDBX0001F", "name": "Rahul Kumar" }
```

- `SNDBX0001F` — valid PAN; name match with Rahul Kumar.
- `SNDBX0002F` — not found / invalid.
- `SNDBX0003F` — valid number but name mismatch.
- `SNDBX0007F` — sandbox rate-limit response.

GSTIN:

```json
{ "gstin": "07SNDBX0001F1ZS", "businessName": "Sandbox Traders" }
```

The GSTIN page exposes sandbox scenarios for valid/active, not-found, cancelled, timeout, unavailable, rate-limited, and insufficient-wallet responses. The example above is the documented request body.

Bank account:

```json
{ "accountNumber": "900000000001", "ifsc": "SNDB0000001", "name": "Ravi Kumar" }
```

The bank-account sandbox page exposes valid, not-found/invalid and name-mismatch scenarios. The integration form provides sample account choices (`900000000001`, `900000000002`, `900000000003`) paired with IFSC `SNDB0000001` and name `Ravi Kumar` for these demo paths.

Sandbox calls use synthetic stored responses and do not debit the wallet. They do not establish that a real PAN, GSTIN or bank account belongs to the applicant. StampMitra does not provide Aadhaar verification. CIBIL is a separate authorised bureau integration.

# UdyamFlow — browser-side verification for the hackathon

## Data flow

1. User enters name, DOB, email, mobile and borrower/business fields.
2. Browser validates the field formats.
3. Browser generates a six-digit OTP and sends it to same-origin Next.js routes:
   - `POST /api/otp/email` forwards the request to EmailJS from the Next.js server.
   - `POST /api/otp/sms` forwards the request to 2Factor from the Next.js server.
4. Browser compares the entered OTP with the code held in browser memory. Code expires after five minutes and has a five-attempt cap.
5. Browser performs local PAN/GSTIN format checks.
6. If the required checks pass and consent is accepted, the frontend sends only contract-allow-listed registration fields to `POST /auth/register`.
7. The backend stores the supported profile fields, sets an HttpOnly refresh cookie and returns the access-token session.

The backend contract explicitly does not accept `verificationEvidence`, bank account details, StampMitra provider metadata, or verification flags. Email/mobile OTP tokens may be included as optional compatibility fields, but the backend ignores them and does not mark either contact as verified.

## Required `.env.local`

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
API_INTERNAL_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_ENABLE_DEMO_AUTH=false

EMAILJS_SERVICE_ID=
EMAILJS_TEMPLATE_ID=
EMAILJS_PUBLIC_KEY=
EMAILJS_PRIVATE_KEY=

TWOFACTOR_API_KEY=
TWOFACTOR_TEMPLATE_NAME=LOGIN_OTP
NEXT_PUBLIC_ENABLE_LOCAL_OTP_FALLBACK=true
```

No domain purchase is required for EmailJS. EmailJS Free currently advertises 200 email requests/month. Current 2Factor pricing is pay-per-SMS; check your dashboard for any starter/test credits.

## Provider template setup

EmailJS template variables:
- `to_email` — recipient email
- `otp_code` — six-digit code
- `app_name` — UdyamFlow
- `expiry_minutes` — 5

The EmailJS template's "To Email" setting must use `{{to_email}}`.

2Factor template:
- Template name defaults to `LOGIN_OTP`.
- Template body must contain the provider's `var1` substitution for the OTP.
- Use the exact template name and approved SMS template from the 2Factor dashboard.

## API behaviour / browser restrictions

- The browser only calls same-origin `/api/otp/email` and `/api/otp/sms` endpoints. Next.js forwards requests to EmailJS and 2Factor server-to-server, avoiding browser-to-provider CORS restrictions.
- EmailJS REST route uses service ID, template ID, public key (`user_id`), private key (`accessToken`) and template parameters. `EMAILJS_PRIVATE_KEY` is required by the current EmailJS account configuration and must remain server-only.
- 2Factor route calls `POST https://2factor.in/API/V1/OTP/SEND` with `X-API-Key` and JSON fields `to`, `template_name`, `var1`. Sender/template approval and available credits still apply.
- StampMitra must not be called from the application's frontend. Its API Security Policy prohibits browser-exposed API credentials, and its PAN guide says calls must be server-side. This project deliberately does not put a StampMitra key in the browser. Local PAN/GSTIN validation is format-only. Use the official hosted StampMitra playground for manual sandbox test requests or have the backend make the provider call.

## Registration payload contract

The frontend uses an allow-list serializer in `src/lib/auth/client.ts`. It sends the role-specific borrower/lender fields defined by the backend contract and excludes all UI-only verification evidence, bank account details, provider responses, provider metadata and verification flags. The optional `emailVerificationToken` and `mobileVerificationToken` are compatibility fields only; the backend ignores them. Do not treat browser-side OTP completion or local PAN/GSTIN format checks as authoritative identity verification.

## `NEXT_PUBLIC_ENABLE_DEMO_AUTH`

Set `false` to send validated registration payloads to the backend. When set to `true`, the current AuthProvider creates a local demo session and skips `/auth/register`.

## CIBIL and loan-assessment boundary

CIBIL score retrieval is not a local format check. The frontend must not accept a typed score as verified. For the hackathon, use CIBIL's official synthetic `Try it out` environment or clearly labelled mock data. Real borrower credit-report pulls require an authorised organisation/member integration and product-specific access. Capture separate, application-specific credit-bureau consent immediately before the inquiry; registration privacy consent is not CIBIL consent.

Useful underwriting inputs already collected by the borrower flow include date of birth, PAN, business constitution, years operating, monthly revenue, business expenses and existing monthly EMI commitments. The loan application should separately collect loan purpose, requested amount, tenure and application-specific repayment information. Self-declared revenue/expenses/EMIs remain `SELF_DECLARED` until corroborated by permitted financial records.

## Verification status vocabulary

Use separate statuses per attribute:
- `FORMAT_VALID` — local format check only.
- `CLIENT_VERIFIED` — OTP matched in the browser for this demo; not tamper-proof.
- `DEMO_ONLY` — simulated provider outcome.
- `SOURCE_VERIFIED` — only after an authoritative provider response is received through an approved integration.
- `MISMATCH`, `FAILED`, `PENDING`, `MANUAL_REVIEW` — use as applicable.

Do not merge these into a single `KYC_VERIFIED` flag.


## CIBIL process and identity-data cross-check

### What registration currently collects

| Field | Why it matters | What the frontend can establish |
|---|---|---|
| Legal name | Identity/bureau matching | One full-name field; user-declared and not independently verified. CIBIL's actual schema may require field mapping such as first/last name; confirm from its Swagger docs. |
| Date of birth | Identity/bureau matching | Date validity and age range only |
| Email | Contact | OTP possession check; not civil identity |
| Mobile | Contact / bureau matching | SMS OTP possession check; not civil identity |
| PAN | Primary Indian tax/identity identifier | Structure/category format only; not allotment, active status or name/DOB match |
| Gender / structured first and last name | May be product-specific bureau match inputs | Not currently collected as separate fields; confirm whether required in the subscribed CIBIL API Swagger before adding |
| Address, city, state, PIN | Identity matching / correspondence | Required fields and PIN format only |
| GSTIN | Business/taxpayer matching | GSTIN structure plus base-36 checksum only; not GSTN registration status |
| Business name/type, operating history, revenue, expenses, EMI | Business underwriting | Self-declared until corroborated by authorised financial/tax records |

### What the checks mean

- Email OTP and mobile OTP prove control of those channels at that moment. They do not prove the legal identity of the person.
- PAN structural validation checks the standard 10-character pattern and the 4th-character taxpayer category. It does not verify whether PAN is allotted/active or whether the name and DOB match the Income Tax Department record. A real PAN validation requires an authorised PAN verification response.
- GSTIN validation checks pattern and check character. It does not prove that the GSTIN exists, is active, belongs to the entered business, or has matching legal/trade name. Those require an authorised GSTN/GSP/provider response.
- Aadhaar number format/checksum is not Aadhaar authentication. UIDAI's Secure QR / e-Aadhaar offline route validates a digitally signed document. A non-registered verifier is limited to authenticity/display verification; Aadhaar App VC integration requires OVSE registration and its requirements. Do not collect or store a full Aadhaar number just to run a checksum.
- Bank account number + IFSC format is not proof of account ownership. An authorised bank-account verification response is required for holder-name matching.

### CIBIL API availability and correct process

1. Use the **Consumer Credit Risk Assessment** product when the use case is an individual's credit history / score for underwriting. CIBIL's product page describes CreditVision Score (300–900), trended behaviour and credit history. A score output of `-1` is documented for an individual with no CIBIL credit footprint; do not convert that into a normal low score.
2. CIBIL's API Marketplace `Try it Out` environment uses hardcoded synthetic data. Its own FAQ says the sample API key in Specs cannot be used for UAT.
3. To integrate externally, an eligible organisation's Org Admin / designated KAM must arrange marketplace access, one-time UAT/production connectivity, IP whitelisting and SSL certificate setup. UAT and production API keys are issued through the KAM; they cannot be generated by an individual developer from the portal.
4. Capture a separate, application-specific credit-bureau permission before the inquiry. Store the purpose, lender/requesting entity, exact consent wording/version, timestamp and consent decision. Registration's general privacy/identity checkbox is not a substitute for credit-report consent.
5. Use the product's actual Swagger request schema and field dictionary after CIBIL grants portal access. The public product page does not publish all request fields, so do not invent mandatory fields or send an assumed payload. The profile currently supplies name, DOB, PAN, mobile, email and address/PIN to map against the authorised schema.
6. Do not display a user-entered or synthetic score as `CIBIL_VERIFIED`. A CIBIL status can be `NOT_CONNECTED`, `CONSENT_REQUIRED`, `PENDING`, `SOURCE_VERIFIED` (only with an authorised response), `NO_HIT` / bureau-defined no-file status, or `FAILED`.

### Current demo behaviour

The loan application review now has a separate, optional credit-bureau consent checkbox. It records a local demo consent timestamp and the preview explicitly displays `NOT CONNECTED · NOT REQUESTED`. It does not call CIBIL or fabricate a score. To connect CIBIL later, the backend team must integrate the exact CIBIL UAT endpoint/schema using credentials and network setup issued by CIBIL.

### Official references

- CIBIL Consumer Credit Risk Assessment: https://apimarketplace.transunioncibil.com/products/credit-data/consumer-credit-risk-assessment
- CIBIL API Marketplace getting started: https://apimarketplace.transunioncibil.com/getting-started
- CIBIL API Marketplace FAQ: https://apimarketplace.transunioncibil.com/faq
- UIDAI OVSE: https://www.uidai.gov.in/ta/ovse
- UIDAI Aadhaar offline verification playbook: https://www.uidai.gov.in/images/OVSE_Playbook.pdf
- Income Tax Department PAN structure: https://www.incometaxindia.gov.in/documents/d/guest/1-permanent-account-number-pan-pdf

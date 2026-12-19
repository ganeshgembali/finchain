# UdyamFlow — CIBIL and identity verification audit

## Existing profile coverage

The registration flow currently captures legal name as one field, DOB, email, mobile, PAN, address line 1/2, city, state and PIN, plus GSTIN/Udyam ID and business/financial declarations for borrowers. It does not currently capture gender or separate first-name/last-name fields. Whether those are mandatory must be confirmed against the subscribed CIBIL product's Swagger request schema; do not assume or fabricate them. Email and mobile OTP are locally compared in the browser after a provider accepts delivery or the user is explicitly placed into local-demo fallback.

## What is validated vs verified

| Data | Current check | Not proven by the current check |
|---|---|---|
| Email | Six-digit OTP matched in browser | Legal identity or mailbox ownership beyond temporary access |
| Mobile | Six-digit OTP matched in browser | Legal identity or SIM registration identity |
| PAN | Structural pattern and valid 4th-character category | PAN existence, active status, name/DOB match |
| GSTIN | Structure and base-36 check character | GSTN existence, active/cancelled status, legal/trade-name match |
| Aadhaar | No Aadhaar number collected in signup | No Aadhaar authentication is claimed |
| Bank | No bank-account ownership check in signup | Account existence/ownership is not verified |
| Revenue/expenses/EMI | User declaration | Not bank/tax/bureau corroborated |

OTP fields accept only numeric characters. OTP values generated for email/SMS are six-digit decimal strings; leading zeroes are preserved. Incorrect codes, expired codes and attempt-limit errors are rendered on the corresponding OTP control.

## CIBIL findings

- Product to evaluate for individual borrower underwriting: Consumer Credit Risk Assessment. It includes CreditVision Score and credit-history/trended information. The score range is 300–900; CIBIL says `-1` is returned for people with no credit footprint.
- Marketplace `Try it Out` uses hardcoded synthetic data; its sample key is not usable for UAT.
- External UAT and production require an eligible organisation's formal onboarding, KAM coordination, connectivity setup (including IP allowlisting and SSL certificate), and KAM-issued API keys. A developer cannot self-generate these credentials.
- Exact required request fields must come from the subscribed product's Swagger / field dictionary; the public marketing page does not expose the full mandatory schema. UdyamFlow's current identity fields (legal name, DOB, PAN, mobile, email, address and PIN) are the profile information available to map against it. Do not assume optional/mandatory fields before reading the assigned API spec.
- Credit bureau consent is separate from general account registration consent. The loan application review now captures a per-application demo permission with timestamp; the UI clearly says this does not perform a CIBIL request.

## Recommended source/status model

Use a status per attribute rather than a single `KYC_VERIFIED` flag:

- `USER_DECLARED` — borrower supplied the field.
- `FORMAT_VALID` — local format/checksum only.
- `CLIENT_VERIFIED` — email/mobile OTP matched in this browser demo; not tamper-proof.
- `PENDING` — sent to authorised provider and waiting.
- `SOURCE_VERIFIED` — only after a successful authoritative provider response.
- `MISMATCH` — source data conflicts with entered data.
- `FAILED` — provider/source rejected the check.
- `MANUAL_REVIEW` — ambiguous result requires review.
- `NOT_CONNECTED` — no provider integration/credentials available.

Do not promote `FORMAT_VALID` or `CLIENT_VERIFIED` to `SOURCE_VERIFIED`.

## Verification sources and limits

- PAN: local structure check is not a lookup. Use an authorised PAN verification service for allotment/status/name match.
- GSTIN: local structure/check digit is not GSTN lookup. Use authorised GSTN/GSP or provider verification for status and legal/trade name.
- Aadhaar: use UIDAI Secure QR/e-Aadhaar signature verification for offline authenticity. Aadhaar App VC integration requires OVSE registration; checksum on Aadhaar digits alone is not authentication.
- Bank: account and IFSC syntax do not establish ownership; use an authorised penny-drop/bank-account verification response.
- CIBIL: never make up a score. Use CIBIL `Try it Out` only to understand synthetic request/response examples; obtain formal UAT/production access for live integration.

## Official links

- CIBIL Consumer Credit Risk Assessment: https://apimarketplace.transunioncibil.com/products/credit-data/consumer-credit-risk-assessment
- CIBIL Getting Started: https://apimarketplace.transunioncibil.com/getting-started
- CIBIL FAQ: https://apimarketplace.transunioncibil.com/faq
- UIDAI OVSE: https://www.uidai.gov.in/ta/ovse
- UIDAI Offline Verification Playbook: https://www.uidai.gov.in/images/OVSE_Playbook.pdf
- Income Tax Department PAN structure: https://www.incometaxindia.gov.in/documents/d/guest/1-permanent-account-number-pan-pdf

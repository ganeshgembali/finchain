# UdyamFlow authentication and verification setup

The registration page validates the form and generates/compares OTPs in browser state for the hackathon demo. Actual email and SMS delivery is performed by same-origin Next.js route handlers (`/api/otp/email` and `/api/otp/sms`). Those route handlers call EmailJS and 2Factor from the Next.js server, avoiding browser CORS restrictions. The final registration profile is submitted to the configured backend unless demo authentication is enabled.

## 1. Configure frontend environment

Create `frontend/.env.local` using `.env.local.example`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
API_INTERNAL_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_ENABLE_DEMO_AUTH=false

EMAILJS_SERVICE_ID=service_xxxxxxx
EMAILJS_TEMPLATE_ID=template_xxxxxxx
EMAILJS_PUBLIC_KEY=your_emailjs_public_key
EMAILJS_PRIVATE_KEY=your_emailjs_private_key

TWOFACTOR_API_KEY=your_2factor_api_key
TWOFACTOR_TEMPLATE_NAME=LOGIN_OTP

NEXT_PUBLIC_ENABLE_LOCAL_OTP_FALLBACK=true
```

**Do not add `NEXT_PUBLIC_` to the EmailJS or 2Factor values.** The provider credentials are read by server-side route handlers and are not needed in the browser. After modifying `.env.local`, stop Next.js (`Ctrl+C`) and run `npm run dev` again.

## 2. EmailJS setup

1. Connect Gmail under Email Services.
2. Create an email template.
3. Set the template recipient (`To Email`) to `{{to_email}}` (the route also passes `email` for compatibility).
4. Put `{{otp_code}}` in the email body (the route also passes `passcode`), and optionally `{{app_name}}` and `{{expiry_minutes}}`.
5. Copy the Service ID, Template ID and Public Key into the server-only `.env.local` values above.
6. The Next.js route calls EmailJS REST API from the server. If EmailJS rejects non-browser REST requests, enable its dashboard setting for non-browser applications.

## 3. 2Factor setup

1. Create a 2Factor developer account and get its API key.
2. Configure the exact approved OTP template name (`LOGIN_OTP` by default).
3. Ensure the template uses `var1` for the OTP.
4. Add the API key and template name to `.env.local`.
5. The Next.js route calls `POST https://2factor.in/API/V1/OTP/SEND` with `X-API-Key` and JSON `{ "to": "+91...", "template_name": "LOGIN_OTP", "var1": "123456" }`.

2Factor may require sender ID/template approval and account credits. A provider's acceptance response means it accepted the request; it is not a carrier delivery receipt.

## 4. Why the proxy fixes CORS

The browser now makes same-origin requests only:
- `POST /api/otp/email` with `{ "email": "person@example.com", "otp": "123456" }`
- `POST /api/otp/sms` with `{ "mobile": "9876543210", "otp": "123456" }`

Next.js calls EmailJS/2Factor server-to-server. The browser never contacts either provider directly, so provider CORS headers are not involved. If DevTools still shows direct browser requests to `emailjs.com` or `2factor.in`, the old frontend bundle is running; extract this version and restart Next.js from its `frontend` directory.

## 5. Local demo fallback

`NEXT_PUBLIC_ENABLE_LOCAL_OTP_FALLBACK=true` lets the user continue if the provider is unconfigured, rejects the request or cannot be reached. The UI explicitly says no real message was sent and displays a local demo code. Set it to `false` to require provider acceptance.

## 6. What is verified

- Email/SMS: OTP delivery is requested through the provider proxy; OTP comparison remains in the browser for the hackathon demo.
- DOB: parsed and age-checked on submit.
- PAN: format check only.
- GSTIN: format check only.
- Business/financial fields: required/range/number checks.
- Password and confirmation: compared locally.

These client-side OTP checks are not tamper-proof. PAN/GSTIN format checks do not establish that a record exists, is active, or belongs to the applicant. StampMitra is not called from frontend JavaScript; its API security policy prohibits exposing its API key in browser code. Aadhaar and bank ownership are not represented as verified by local checks.

## 7. Final registration request

With `NEXT_PUBLIC_ENABLE_DEMO_AUTH=false`, the registration form sends only the fields allow-listed in `src/lib/auth/client.ts` to `POST /auth/register`. It does not send `verificationEvidence`, bank account details, provider metadata, or verification flags because those fields are not part of the supplied backend contract. With demo authentication enabled, it creates a local session. A failed same-origin proxy/backend request is surfaced to the user rather than being mistaken for a live backend registration.

## Refresh-cookie proxy configuration

The frontend now proxies all contract API calls through same-origin Next.js routes under `/api/v1`. Authentication routes at `/api/v1/auth/*` preserve the backend's HttpOnly refresh cookie on the frontend origin and forward it back to the backend on refresh/logout. Protected resource requests forward the in-memory bearer token. Set both API base URLs in `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
API_INTERNAL_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_ENABLE_DEMO_AUTH=false
```

For deployments where the Next.js server reaches the API at a different host (for example an internal Docker service name), set `API_INTERNAL_BASE_URL` to that server-reachable address. Do not set it to a browser-only hostname that the Next.js server cannot resolve.

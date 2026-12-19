# OTP proxy routes

- `POST /api/otp/email` accepts `{ "email": "person@example.com", "otp": "123456" }` and sends through EmailJS.
- `POST /api/otp/sms` accepts `{ "mobile": "9876543210", "otp": "123456" }` and sends through 2Factor.

Both calls are same-origin from the browser to Next.js, so the browser never makes a cross-origin provider request. Provider credentials are read from server-side `.env.local` variables and must not use `NEXT_PUBLIC_` prefixes.

## 2Factor endpoint compatibility

The SMS route first tries the current 2Factor JSON endpoint documented as `POST https://2factor.in/API/V1/OTP/SEND`, with `X-API-Key` and `{ to, template_name, var1 }`. If that endpoint returns a 404/HTML not-found response, it retries the classic manual-OTP endpoint documented for custom templates: `GET https://2factor.in/API/V1/{api_key}/SMS/{phone_number}/{otp}/{template_name}`. The classic route is useful for accounts created through the legacy OTP template/Sender ID dashboard.

A successful response is recognised from either `{ "status": "sent", "session_id": "..." }` (JSON API) or `{ "Status": "Success", "Details": "..." }` (classic API). Other responses are returned as a visible error; an HTTP 404 is never treated as a successful send.

## Next.js route handlers

These are `POST` Route Handlers using the standard Web `Request` and `Response` APIs. Provider credentials remain server-side, and the routes return no-store responses.

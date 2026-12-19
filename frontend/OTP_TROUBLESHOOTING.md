# UdyamFlow OTP setup and troubleshooting

## Environment variables

Add these to `frontend/.env.local` (copy from `.env.local.example`):

```env
EMAILJS_SERVICE_ID=service_xxxxx
EMAILJS_TEMPLATE_ID=template_xxxxx
EMAILJS_PUBLIC_KEY=your_emailjs_public_key
EMAILJS_PRIVATE_KEY=your_emailjs_private_key
TWOFACTOR_API_KEY=your_2factor_api_key
TWOFACTOR_TEMPLATE_NAME=LOGIN_OTP
NEXT_PUBLIC_ENABLE_LOCAL_OTP_FALLBACK=true
```

`EMAILJS_PRIVATE_KEY` is required for the server-side EmailJS REST request in this project. It is passed in the JSON body as `accessToken` (case-sensitive). The `EMAILJS_PUBLIC_KEY` is passed as `user_id`. The public and private keys must come from the same EmailJS account. Never put the Private Key in a `NEXT_PUBLIC_` variable. EmailJS documents `accessToken` as the Private Key parameter: https://www.emailjs.com/docs/rest-api/send/.

After editing `.env.local`, stop the Next.js dev server and restart `npm run dev`. Next.js does not reload environment variables in an already-running process.

## EmailJS HTTP 403: Missing or invalid Private Key

1. Open EmailJS Dashboard → Account → General / API Keys.
2. Copy the **Private Key**, not the Public Key.
3. Set it as `EMAILJS_PRIVATE_KEY=...` in `frontend/.env.local`.
4. Confirm the Public Key and Private Key belong to the same EmailJS account.
5. Restart Next.js completely.
6. The EmailJS route sends `accessToken: privateKey` alongside `user_id: publicKey`.

## 2Factor SMS request

The current 2Factor documentation shows:

- URL: `POST https://2factor.in/API/V1/OTP/SEND`
- Header: `X-API-Key: <your API key>`
- JSON body: `{ "to": "+919876543210", "template_name": "LOGIN_OTP", "var1": "472918" }`
- A successful example response contains `{ "status": "sent", "session_id": "..." }`.

Source: https://www.2factor.in/v4/services/bulk-sms-api.html

The app generates a six-digit numeric OTP and sends that value as `var1`. Ensure the template name matches the approved template in your 2Factor dashboard and the template message has the corresponding variable placeholder. DLT/entity/template approval and account balance/permissions still apply.

This app also retains the classic manual-OTP endpoint as a compatibility retry only if the current endpoint returns 404. If both return errors, the message shown below the button is the provider response summary; it does not mark live delivery as successful.

## Wrong OTP and numeric-only entry

- OTP generation returns exactly six digits, including leading zeroes.
- The OTP input strips non-digits and caps the value at six characters.
- Entering a wrong OTP displays the error in the relevant email/mobile OTP control.
- A challenge expires after five minutes and locks after five incorrect attempts.
- A provider failure can use the optional local demo fallback. The UI labels the code as `DEMO OTP` and explicitly says no message was sent.

## Next.js 16 route configuration

The OTP Route Handlers use standard Web `Request` and `Response` APIs. They deliberately do not export `runtime`, `dynamic` or `force-dynamic`. POST Route Handlers are not cached by default, and the default runtime is Node.js.

## Run

```bash
cd frontend
npm install
npm run dev
```

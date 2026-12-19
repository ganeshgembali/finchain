# UdyamFlow local demo authentication

Use this mode only to preview the role-based frontend before the authentication backend is available.

## Enable demo authentication

Add this to `.env.local` in the frontend project:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_ENABLE_DEMO_AUTH=true
```

Restart the Next.js development server after changing environment variables.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Borrower | `borrower@udyamflow.demo` | `Borrower@123` |
| Lender | `lender@udyamflow.demo` | `Lender@123` |
| Admin | `admin@udyamflow.demo` | `Admin@123` |
| Auditor | `auditor@udyamflow.demo` | `Auditor@123` |

The login page displays these accounts when demo mode is enabled. Select an account card to fill the login form.

## Dashboard destinations

- Borrower: `/borrower`
- Lender: `/lender/dashboard`
- Admin: `/admin/dashboard`
- Auditor: `/auditor/dashboard`

## Behaviour and limitations

- Demo login and registration are local frontend operations. They do not contact the backend or create database users.
- The demo session is stored in `sessionStorage`, so it survives page reloads in the current tab and is cleared when the tab session ends or the user signs out.
- A demo access-token placeholder is used only to represent the authenticated UI state. It is not a JWT and must never be sent to backend APIs.
- `authorizedFetch` intentionally blocks API requests during demo sessions. Dashboard pages should use the existing mock data services while demo mode is enabled.
- Registration creates a temporary borrower/lender demo session. It does not provision a reusable backend account.
- Admin and auditor demo accounts are for UI testing only; public registration remains limited to borrower and lender.
- The lender dashboard starts with a populated application queue (pending, approved and rejected records). Borrower applications submitted in the same browser are added to that queue, and lender decisions are saved so the updated status remains visible after navigation or refresh.

## Borrower-to-lender application flow

1. Enable `NEXT_PUBLIC_ENABLE_DEMO_AUTH=true` in `.env.local` and restart the frontend.
2. Sign in with the borrower account, submit an application, then sign out.
3. Sign in with the lender account in the same browser and open **Application review**. The new application appears in the pending queue with the borrower business and financial snapshot.
4. Record a decision. The lender queue and the matching borrower workspace keep the updated application status.

The shared preview portfolio uses browser `localStorage`, so it is shared by the borrower and lender accounts on the same browser and frontend origin. It is not a cross-device or production database; live accounts continue to use the lender API.

## Switch back to the real backend

Set:

```env
NEXT_PUBLIC_ENABLE_DEMO_AUTH=false
```

Restart the development server. The existing API authentication path will be used again. Remove any demo-only credentials before deploying or sharing a production build.

**Security note:** `NEXT_PUBLIC_*` values are embedded in the browser bundle. The demo credentials are therefore public by design. Never use real credentials or enable this mode in production.

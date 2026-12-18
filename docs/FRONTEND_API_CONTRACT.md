# UdyamFlow backend: frontend API contract

This describes the **implemented and tested** backend API. Every response example below was captured from a live run (Express API + the real Python ML model + a MongoDB-compatible database) with synthetic data; JWTs are redacted. The full schema is `docs/api-spec.yaml` (Swagger UI at `http://localhost:5000/api/v1/docs`).

## Basics

- **Base URL:** `http://localhost:5000/api/v1` (open the frontend at `http://localhost:3000`; CORS allows that origin with credentials).
- **Auth:** send `Authorization: Bearer <accessToken>`. The access token (15 min) comes from register/login/refresh. Keep it in memory.
- **Refresh:** an HttpOnly cookie `udyamflow_refresh` (path `/api/v1/auth`). Call `POST /auth/refresh` and `POST /auth/logout` with `fetch(..., { credentials: 'include' })`. JavaScript cannot read the cookie.
- **Envelope:** success `{ success: true, data, message, requestId }` (lists add `meta: { page, limit, total, totalPages }`); error `{ success: false, error: { code, message, details? }, requestId }`.
- **Amounts:** whole INR integers. Timestamps: ISO 8601 UTC.
- **Status codes:** 200 read/update, 201 created, 400 malformed/invalid (`VALIDATION_ERROR`, with per-field `details`), 401 unauthenticated, 403 wrong role, 404 not found (also used when a resource exists but belongs to someone else), 409 duplicate/conflict/invalid state, 422 business rule, 429 rate limited, 502/503 ML service problems on the manual assess route.
- **Unknown fields are rejected** (400) on every write endpoint.

### What the frontend must NOT send

`borrowerId`, `userId`, `lenderId`, `role` changes, `status`, risk score/category, ML output, `recommendedAmount`, `repaymentHistoryScore`, `incomeStability`, `cashFlowVariability`, `approvedAmount` (except in a lender APPROVE decision), final decisions, verification flags. The backend takes identities from the token and computes everything else.

### Out of scope for this backend

- **OTP:** email and SMS OTP are handled by the frontend. There are **no** backend OTP send/verify routes. `emailVerificationToken` and `mobileVerificationToken` may be included in registration; they are ignored (not validated, stored, logged or returned), and the backend does not mark email or mobile as verified.
- **CIBIL** is optional, borrower-provided and **unverified**. It is stored on the loan application and shown to lenders. It is **not** part of the ML model's feature vector and does not change the prediction.
- **Risk assessment runs automatically** when a loan is submitted. The frontend never needs to call `/assess`.
- Disbursement, repayments, documents/IPFS and blockchain are not implemented. Approval is not disbursement.

---

## Auth

### POST /api/v1/auth/register  (public, rate limited)

Creates the user, its role profile and a session (auto-login). Roles: `BORROWER` or `LENDER` only.

| Field | Required | Notes |
|---|---|---|
| name, email, password, role | yes | password 10-128 chars with a letter and a digit |
| mobile | no | 10-digit Indian number; `+91`, spaces, hyphens stripped; unique |
| dateOfBirth | no | `YYYY-MM-DD`, not in the future |
| consents | no | `{ privacyNotice: boolean, identityVerification: boolean }`; stored with a timestamp |
| emailVerificationToken, mobileVerificationToken | no | ignored |
| **BORROWER:** businessName, businessType, monthlyRevenue, monthlyBusinessExpenses, existingMonthlyEmi | yes | businessType: PROPRIETORSHIP, PARTNERSHIP, PRIVATE_LIMITED, LLP, PUBLIC_LIMITED, OTHER |
| **BORROWER:** yearsOperating, pan, gstin, udyamRegistrationNumber, addressLine1, addressLine2, city, state, postalCode | no | PAN `ABCDE1234F`, GSTIN 15 chars, Udyam `UDYAM-XX-00-0000000`, PIN 6 digits (case-insensitive, stored upper-case) |
| **LENDER:** institutionName | yes | |

Request (borrower):
```json
{
  "name": "Aarav Kumar", "email": "aarav@example.com", "mobile": "9876543210",
  "password": "StrongPassword@123", "role": "BORROWER", "dateOfBirth": "1999-04-21",
  "emailVerificationToken": "ignored-if-present", "mobileVerificationToken": "ignored-if-present",
  "consents": { "privacyNotice": true, "identityVerification": true },
  "pan": "ABCDE1234F", "businessName": "Aarav Traders", "businessType": "PROPRIETORSHIP",
  "yearsOperating": 3, "monthlyRevenue": 150000, "monthlyBusinessExpenses": 90000,
  "existingMonthlyEmi": 5000, "city": "Vijayawada", "state": "Andhra Pradesh"
}
```
201 response (also sets the refresh cookie):
```json
{
  "success": true,
  "data": {
    "accessToken": "<redacted JWT>",
    "expiresIn": 900,
    "user": {
      "id": "6b2566620de8f76320ea25cc",
      "email": "aarav@example.com",
      "mobile": "9876543210",
      "name": "Aarav Kumar",
      "role": "BORROWER",
      "status": "ACTIVE",
      "createdAt": "2026-12-18T16:59:14.682Z"
    },
    "profile": {
      "id": "6b2566620de8f76320ea25cd",
      "userId": "6b2566620de8f76320ea25cc",
      "businessName": "Aarav Traders",
      "businessType": "PROPRIETORSHIP",
      "yearsOperating": 3,
      "monthlyRevenue": 150000,
      "monthlyBusinessExpenses": 90000,
      "existingMonthlyEmi": 5000,
      "udyamRegistrationNumber": null,
      "addressLine1": null,
      "addressLine2": null,
      "city": "Vijayawada",
      "state": "Andhra Pradesh",
      "postalCode": null,
      "panMasked": "XXXXXX234F",
      "gstinMasked": null,
      "estimatedMonthlyCashFlow": 60000,
      "createdAt": "2026-12-18T16:59:14.690Z",
      "updatedAt": "2026-12-18T16:59:14.690Z"
    }
  },
  "message": "Registration successful",
  "requestId": "b213597a-3807-4cbb-946c-29c4c54be449"
}
```

Lender request `{ "name": "Lena Lender", "email": "lena@example.com", "password": "...", "role": "LENDER", "institutionName": "Sample Finance" }` returns the same shape with a lender profile:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6b2566620de8f76320ea25d0",
      "email": "lena@example.com",
      "mobile": null,
      "name": "Lena Lender",
      "role": "LENDER",
      "status": "ACTIVE",
      "createdAt": "2026-12-18T16:59:14.737Z"
    },
    "profile": {
      "id": "6b2566620de8f76320ea25d1",
      "userId": "6b2566620de8f76320ea25d0",
      "institutionName": "Sample Finance",
      "createdAt": "2026-12-18T16:59:14.745Z",
      "updatedAt": "2026-12-18T16:59:14.745Z"
    }
  },
  "message": "Registration successful",
  "requestId": "244d6af5-4c0b-44d3-b483-9479f0f68e0e"
}
```

Errors: 400 `VALIDATION_ERROR` (e.g. role `ADMIN`, missing borrower financials, unknown field), 409 `EMAIL_TAKEN` / `MOBILE_TAKEN`:
```json
{
  "success": false,
  "error": {
    "code": "EMAIL_TAKEN",
    "message": "An account with this email already exists"
  },
  "requestId": "36f4f9c5-b0f3-45ee-b2f0-16b3517fc09c"
}
```

### POST /api/v1/auth/login  (public, rate limited)
Request `{ "email", "password" }`. 200 response: same shape as register without `profile`. Failures return the generic 401 `INVALID_CREDENTIALS`; 5 failures lock the account for 15 minutes; disabled accounts get 403 `ACCOUNT_DISABLED`.

### POST /api/v1/auth/refresh, POST /api/v1/auth/logout  (cookie, `credentials: 'include'`)
Refresh returns a new access token and rotates the cookie (401 if missing/invalid/reused). Logout revokes the session and clears the cookie; always 200.

### GET /api/v1/auth/me  (any signed-in user)
```json
{
  "success": true,
  "data": {
    "id": "6b2566620de8f76320ea25cc",
    "email": "aarav@example.com",
    "mobile": "9876543210",
    "name": "Aarav Kumar",
    "role": "BORROWER",
    "status": "ACTIVE",
    "createdAt": "2026-12-18T16:59:14.682Z"
  },
  "message": "Request completed successfully",
  "requestId": "c91f0054-2e36-4604-bec9-c959953c479b"
}
```

---

## Borrower  (role BORROWER; only the caller's own data)

### GET /api/v1/borrower/profile
PAN and GSTIN are masked (a GSTIN embeds the PAN). `estimatedMonthlyCashFlow` = revenue - expenses.
```json
{
  "success": true,
  "data": {
    "id": "6b2566620de8f76320ea25cd",
    "userId": "6b2566620de8f76320ea25cc",
    "businessName": "Aarav Traders",
    "businessType": "PROPRIETORSHIP",
    "yearsOperating": 3,
    "monthlyRevenue": 150000,
    "monthlyBusinessExpenses": 90000,
    "existingMonthlyEmi": 5000,
    "udyamRegistrationNumber": null,
    "addressLine1": null,
    "addressLine2": null,
    "city": "Vijayawada",
    "state": "Andhra Pradesh",
    "postalCode": null,
    "panMasked": "XXXXXX234F",
    "gstinMasked": null,
    "estimatedMonthlyCashFlow": 60000,
    "createdAt": "2026-12-18T16:59:14.690Z",
    "updatedAt": "2026-12-18T16:59:14.690Z"
  },
  "message": "Request completed successfully",
  "requestId": "8feb42fc-b5c4-45c1-94e7-8d46e63a84d9"
}
```

### PUT /api/v1/borrower/profile
Partial update of the borrower fields listed under registration (at least one). Protected fields (`userId`, `role`, `status`, `repaymentHistoryScore`, `incomeStability`, `cashFlowVariability`, `riskScore`, `recommendedAmount`, verification flags) → 400. Existing loan applications keep the figures they were submitted with. If the borrower has no profile, the core fields are required (`422 PROFILE_INCOMPLETE`) and the response is 201.

Request `{ "city": "Guntur" }` → 200 with the updated profile (same shape as GET).

### GET /api/v1/borrower/dashboard
```json
{
  "success": true,
  "data": {
    "profileComplete": true,
    "totalApplications": 1,
    "pendingApplications": 1,
    "approvedApplications": 0,
    "rejectedApplications": 0,
    "activeLoans": 0,
    "totalRequestedAmount": 0,
    "applicationsByStatus": {
      "PENDING_LENDER_DECISION": 1
    },
    "recentApplications": [
      {
        "id": "6b2566620de8f76320ea25d5",
        "loanNumber": "UF-20261218-3XW4MGRA",
        "borrowerId": "6b2566620de8f76320ea25cc",
        "product": {
          "id": "6b256662af5002b984d70b20",
          "productId": "SMALL-BIZ",
          "name": "Small Business Loan"
        },
        "requestedAmount": 100000,
        "purpose": "Working capital",
        "tenureMonths": 12,
        "applicationDate": "2026-12-18T16:59:14.909Z",
        "status": "PENDING_LENDER_DECISION",
        "monthlyIncome": 60000,
        "existingMonthlyObligations": 5000,
        "repaymentHistoryScore": null,
        "incomeStability": null,
        "cashFlowVariability": null,
        "financialSnapshot": {
          "monthlyRevenue": 150000,
          "monthlyBusinessExpenses": 90000,
          "existingMonthlyEmi": 5000,
          "estimatedMonthlyCashFlow": 60000
        },
        "cibil": {
          "score": 735,
          "source": "BORROWER_PROVIDED",
          "verificationStatus": "UNVERIFIED"
        },
        "assessmentStatus": "COMPLETED",
        "assessmentMessage": null,
        "assessmentUpdatedAt": "2026-12-18T16:59:15.037Z",
        "riskAssessmentId": "6b2566630de8f76320ea25d6",
        "assignedLenderId": null,
        "decisionId": null,
        "decision": null,
        "approvedAmount": null,
        "version": 2,
        "createdAt": "2026-12-18T16:59:14.910Z",
        "updatedAt": "2026-12-18T16:59:15.046Z"
      }
    ]
  },
  "message": "Request completed successfully",
  "requestId": "ed175f8e-8388-4f3c-b490-17c0f4c7a87e"
}
```

---

## Loans

### POST /api/v1/loans  (BORROWER)

| Field | Required | Notes |
|---|---|---|
| productId | yes | from `GET /loan-products` (e.g. `SMALL-BIZ`); amount and tenure must fit the product limits (`422 PRODUCT_RULES_VIOLATED` with `details`) |
| requestedAmount | yes | whole INR |
| tenureMonths | yes | 1-120 |
| purpose | yes | 3-500 chars |
| cibilScore | no | integer 300-900, or `null`/absent for "not provided". `0`, decimals, strings and out-of-range values → 400 |

Generated by the backend: `id`, `loanNumber`, `borrowerId`, `status`, `financialSnapshot` (copied from the profile), ML inputs, `cibil` (`source`/`verificationStatus`), assessment fields, decision fields.

The application is saved first, then assessed automatically. Response 201 in every case; check `assessmentStatus`:

| assessmentStatus | status | Meaning |
|---|---|---|
| `COMPLETED` | `PENDING_LENDER_DECISION` | model result stored; `risk` summary included |
| `NEEDS_REVIEW` | `PENDING_LENDER_DECISION` | the model cannot score it safely (e.g. cash flow outside the model's range); a lender reviews manually; `risk: null` |
| `FAILED` | `SUBMITTED` | the ML call failed (e.g. service down); the application is kept; a lender can retry |

Request:
```json
{ "productId": "SMALL-BIZ", "requestedAmount": 100000, "tenureMonths": 12, "purpose": "Working capital", "cibilScore": 735 }
```
201 response (real model output):
```json
{
  "success": true,
  "data": {
    "id": "6b2566620de8f76320ea25d5",
    "loanNumber": "UF-20261218-3XW4MGRA",
    "borrowerId": "6b2566620de8f76320ea25cc",
    "product": {
      "id": "6b256662af5002b984d70b20",
      "productId": "SMALL-BIZ",
      "name": "Small Business Loan"
    },
    "requestedAmount": 100000,
    "purpose": "Working capital",
    "tenureMonths": 12,
    "applicationDate": "2026-12-18T16:59:14.909Z",
    "status": "PENDING_LENDER_DECISION",
    "monthlyIncome": 60000,
    "existingMonthlyObligations": 5000,
    "repaymentHistoryScore": null,
    "incomeStability": null,
    "cashFlowVariability": null,
    "financialSnapshot": {
      "monthlyRevenue": 150000,
      "monthlyBusinessExpenses": 90000,
      "existingMonthlyEmi": 5000,
      "estimatedMonthlyCashFlow": 60000
    },
    "cibil": {
      "score": 735,
      "source": "BORROWER_PROVIDED",
      "verificationStatus": "UNVERIFIED"
    },
    "assessmentStatus": "COMPLETED",
    "assessmentMessage": null,
    "assessmentUpdatedAt": "2026-12-18T16:59:15.037Z",
    "riskAssessmentId": "6b2566630de8f76320ea25d6",
    "assignedLenderId": null,
    "decisionId": null,
    "decision": null,
    "approvedAmount": null,
    "version": 2,
    "createdAt": "2026-12-18T16:59:14.910Z",
    "updatedAt": "2026-12-18T16:59:15.046Z",
    "risk": {
      "id": "6b2566630de8f76320ea25d6",
      "defaultProbability": 0.02837226253599447,
      "riskCategory": "LOW",
      "modelVersion": "random_forest-20261218-fd44db55",
      "modelType": "random_forest",
      "imputedFeatures": [
        "repaymentHistoryScore",
        "incomeStability",
        "... 1 more"
      ],
      "recommendation": {
        "amount": 100000,
        "manualReviewRequired": false,
        "policy": "HACKATHON_DEMO_POLICY",
        "policyVersion": "1",
        "reason": "LOW model risk. Installment allowance 50% of estimated cash flow minus existing EMI; covers the requested amount."
      },
      "assessedAt": "2026-12-18T16:59:15.023Z"
    }
  },
  "message": "Loan application submitted and assessed",
  "requestId": "64a7fb1a-5f38-4651-ad43-992bdbc79a30"
}
```

ML service down (`FAILED`, kept as `SUBMITTED`):
```json
{
  "success": true,
  "data": {
    "id": "6b2566630de8f76320ea25d9",
    "status": "SUBMITTED",
    "assessmentStatus": "FAILED",
    "assessmentMessage": "ML_UNAVAILABLE: The risk assessment service is currently unavailable",
    "riskAssessmentId": null,
    "risk": null
  },
  "message": "Loan application submitted; risk assessment did not complete and can be retried",
  "requestId": "9974f6a8-45ef-4bc8-b354-088649a02528"
}
```

Cash flow outside the model's range (`NEEDS_REVIEW`):
```json
{
  "success": true,
  "data": {
    "id": "6b2566630de8f76320ea25da",
    "status": "PENDING_LENDER_DECISION",
    "monthlyIncome": 500,
    "financialSnapshot": {
      "monthlyRevenue": 50000,
      "monthlyBusinessExpenses": 49500,
      "existingMonthlyEmi": 5000,
      "estimatedMonthlyCashFlow": 500
    },
    "assessmentStatus": "NEEDS_REVIEW",
    "assessmentMessage": "CASH_FLOW_OUT_OF_MODEL_RANGE: Estimated monthly cash flow (revenue minus expenses) is ₹500; the model accepts ₹1000-₹1000000.",
    "risk": null
  },
  "message": "Loan application submitted; routed to manual lender review",
  "requestId": "5e3a233c-8dc3-4201-af1d-5b5e79802de7"
}
```

Errors: 400 (validation, e.g. `cibilScore: 0`), 403 (not a borrower), 404 (unknown product), 422 `PROFILE_REQUIRED`, `PROFILE_INCOMPLETE`, `PRODUCT_INACTIVE`, `PRODUCT_RULES_VIOLATED`:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "location": "body",
        "path": "purpose",
        "message": "Too small: expected string to have >=3 characters"
      },
      {
        "location": "body",
        "path": "cibilScore",
        "message": "must be between 300 and 900"
      }
    ]
  },
  "requestId": "d263d352-90f9-43a6-92c5-fc2e2bc44162"
}
```

### GET /api/v1/loans  (any role, scoped)
Borrower: own applications. Lender: unassigned applications in SUBMITTED/ASSESSED/PENDING_LENDER_DECISION plus those assigned to them. Admin/auditor: all (read-only). Query: `page`, `limit` (≤100), `status`, `productId`, `from`, `to` (ISO), `sortBy` (`applicationDate`, `requestedAmount`, `status`, `loanNumber`), `order` (`asc`/`desc`). Response: `data: Loan[]` + `meta`.

### GET /api/v1/loans/:loanId
Same visibility rule; someone else's loan returns 404 (not 403); malformed id → 400. Response `data`: the same `Loan` object as above (without `risk`).

### GET /api/v1/loans/:loanId/risk
The stored assessment. Same visibility rule.
```json
{
  "success": true,
  "data": {
    "id": "6b2566630de8f76320ea25d6",
    "loanId": "6b2566620de8f76320ea25d5",
    "assessedBy": "6b2566620de8f76320ea25cc",
    "trigger": "AUTOMATIC",
    "defaultProbability": 0.02837226253599447,
    "riskCategory": "LOW",
    "thresholds": {
      "medium": 0.15,
      "high": 0.4
    },
    "modelVersion": "random_forest-20261218-fd44db55",
    "modelType": "random_forest",
    "inputFeatures": {
      "monthlyIncome": 60000,
      "existingMonthlyObligations": 5000,
      "requestedAmount": 100000,
      "tenureMonths": 12,
      "repaymentHistoryScore": null,
      "incomeStability": null,
      "cashFlowVariability": null
    },
    "derivedFeatures": {
      "debtToIncomeRatio": 0.08333333333333333,
      "loanToAnnualIncomeRatio": 0.1388888888888889,
      "installmentToIncomeRatio": 0.1388888888888889,
      "projectedObligationRatio": 0.22222222222222224
    },
    "featureSources": {
      "monthlyIncome": "ESTIMATED: monthlyRevenue - monthlyBusinessExpenses from the profile snapshot (business cash-flow proxy, not verified personal income)",
      "existingMonthlyObligations": "PROFILE_SNAPSHOT: existingMonthlyEmi (INR per month)",
      "requestedAmount": "LOAN_APPLICATION",
      "tenureMonths": "LOAN_APPLICATION",
      "repaymentHistoryScore": "NOT_AVAILABLE: no backend observations exist; sent as null and imputed by the ML pipeline",
      "incomeStability": "NOT_AVAILABLE: no backend observations exist; sent as null and imputed by the ML pipeline",
      "cashFlowVariability": "NOT_AVAILABLE: no backend observations exist; sent as null and imputed by the ML pipeline"
    },
    "imputedFeatures": [
      {
        "feature": "repaymentHistoryScore",
        "label": "Repayment history score",
        "imputedValue": 71.1,
        "source": "SimpleImputer(strategy='median') fitted on the training split (part of the model pipeline)"
      },
      {
        "feature": "incomeStability",
        "label": "Income stability score",
        "imputedValue": 62.2,
        "source": "SimpleImputer(strategy='median') fitted on the training split (part of the model pipeline)"
      },
      {
        "feature": "cashFlowVariability",
        "label": "Cash-flow variability",
        "imputedValue": 37.95,
        "source": "SimpleImputer(strategy='median') fitted on the training split (part of the model pipeline)"
      }
    ],
    "explanation": {
      "method": "SHAP TreeExplainer",
      "contributionUnit": "probability",
      "baseValue": 0.20157638888888896,
      "topFactors": [
        {
          "feature": "projectedObligationRatio",
          "label": "Projected obligation ratio (existing + new installment, vs income)",
          "value": 0.22222222222222224,
          "contribution": -0.0577900694970457,
          "direction": "DECREASES_RISK",
          "imputed": false
        },
        {
          "feature": "installmentToIncomeRatio",
          "label": "Estimated installment-to-income ratio",
          "value": 0.1388888888888889,
          "contribution": -0.04875393662039255,
          "direction": "DECREASES_RISK",
          "imputed": false
        },
        {
          "feature": "loanToAnnualIncomeRatio",
          "label": "Loan-to-annual-income ratio",
          "value": 0.1388888888888889,
          "contribution": -0.025291008826180232,
          "direction": "DECREASES_RISK",
          "imputed": false
        },
        "... 2 more"
      ],
      "summary": "The model estimates a 2.8% chance of default, which is LOW risk. Factors that lowered it: Projected obligation ratio (existing + new installment, vs income) (0.22); Estimated installment-to-income ratio (0.14); Loan-to-annual-income ratio (0.14); Cash-flow variability (38/100, imputed); Requested loan amount (₹100,000). This is an estimate from synthetic training data, not a decision."
    },
    "inputWarnings": [],
    "dataQualityWarnings": [
      "monthlyIncome is an estimate (revenue minus expenses), not verified income.",
      "No backend repayment records exist for this borrower, so repayment history was imputed.",
      "No financial time series exists, so income stability and cash-flow variability were imputed."
    ],
    "cibil": {
      "score": 735,
      "source": "BORROWER_PROVIDED",
      "verificationStatus": "UNVERIFIED"
    },
    "recommendation": {
      "amount": 100000,
      "manualReviewRequired": false,
      "policy": "HACKATHON_DEMO_POLICY",
      "policyVersion": "1",
      "reason": "LOW model risk. Installment allowance 50% of estimated cash flow minus existing EMI; covers the requested amount."
    },
    "disclaimer": "Statistical estimate from a demonstration model trained on synthetic data. It is not a credit decision. A human lender decides whether to approve or reject the loan.",
    "assessedAt": "2026-12-18T16:59:15.023Z"
  },
  "message": "Request completed successfully",
  "requestId": "f9bc1cb9-a5af-4617-970e-6ee4de8faa67"
}
```

No model result (PENDING, FAILED or NEEDS_REVIEW) → 404 with the assessment status in `details`:
```json
{
  "success": false,
  "error": {
    "code": "RISK_NOT_FOUND",
    "message": "This loan has no risk assessment",
    "details": {
      "assessmentStatus": "FAILED",
      "assessmentMessage": "ML_UNAVAILABLE: The risk assessment service is currently unavailable"
    }
  },
  "requestId": "65c179be-197b-4144-9714-824eeb217789"
}
```

### POST /api/v1/loans/:loanId/assess  (LENDER, ADMIN; retry only)
Retry for applications whose automatic assessment `FAILED` (status `SUBMITTED`). The frontend does not need it for normal submissions. Response 200: the stored assessment (as above) plus `loanStatus` and `assessmentStatus`; or `{ loanId, assessmentStatus: "NEEDS_REVIEW", assessmentMessage, loanStatus, risk: null }`. Errors: 409 `INVALID_STATE_TRANSITION` (already assessed), 503 `ML_UNAVAILABLE` / `ML_NOT_CONFIGURED`, 502 `ML_AUTH_FAILED` / `ML_BAD_RESPONSE` / `ML_INVALID_RESPONSE`.

### GET /api/v1/loan-products  (any signed-in user)
Active products (`EDU-LOAN`, `SMALL-BIZ`, `MICRO-ENT`, `EMERGENCY` after `npm run seed:demo`), with `minimumAmount`, `maximumAmount`, `minimumTenureMonths`, `maximumTenureMonths`.

---

## Lender  (roles LENDER and ADMIN)

Shared queue: every lender sees unassigned applications awaiting assessment or decision. The first lender to decide is assigned the loan, and other lenders no longer see it. Admins see all applications.

### GET /api/v1/lender/applications
Same query parameters as `GET /loans` (use `status=PENDING_LENDER_DECISION` for the decision queue). Each item is a `Loan` plus `review`. PAN is masked; no mobile, email or other contact data is included.
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2566620de8f76320ea25d5",
      "loanNumber": "UF-20261218-3XW4MGRA",
      "borrowerId": "6b2566620de8f76320ea25cc",
      "product": {
        "id": "6b256662af5002b984d70b20",
        "productId": "SMALL-BIZ",
        "name": "Small Business Loan"
      },
      "requestedAmount": 100000,
      "purpose": "Working capital",
      "tenureMonths": 12,
      "applicationDate": "2026-12-18T16:59:14.909Z",
      "status": "PENDING_LENDER_DECISION",
      "monthlyIncome": 60000,
      "existingMonthlyObligations": 5000,
      "repaymentHistoryScore": null,
      "incomeStability": null,
      "cashFlowVariability": null,
      "financialSnapshot": {
        "monthlyRevenue": 150000,
        "monthlyBusinessExpenses": 90000,
        "existingMonthlyEmi": 5000,
        "estimatedMonthlyCashFlow": 60000
      },
      "cibil": {
        "score": 735,
        "source": "BORROWER_PROVIDED",
        "verificationStatus": "UNVERIFIED"
      },
      "assessmentStatus": "COMPLETED",
      "assessmentMessage": null,
      "assessmentUpdatedAt": "2026-12-18T16:59:15.037Z",
      "riskAssessmentId": "6b2566630de8f76320ea25d6",
      "assignedLenderId": null,
      "decisionId": null,
      "decision": null,
      "approvedAmount": null,
      "version": 2,
      "createdAt": "2026-12-18T16:59:14.910Z",
      "updatedAt": "2026-12-18T16:59:15.046Z",
      "review": {
        "borrower": {
          "name": "Aarav Kumar",
          "businessName": "Aarav Traders",
          "businessType": "PROPRIETORSHIP",
          "yearsOperating": 3,
          "city": "Guntur",
          "state": "Andhra Pradesh",
          "panMasked": "XXXXXX234F"
        },
        "financials": {
          "monthlyRevenue": 150000,
          "monthlyBusinessExpenses": 90000,
          "existingMonthlyEmi": 5000,
          "estimatedMonthlyCashFlow": 60000
        },
        "cibil": {
          "score": 735,
          "source": "BORROWER_PROVIDED",
          "verificationStatus": "UNVERIFIED"
        },
        "assessment": {
          "status": "COMPLETED",
          "message": null
        },
        "risk": {
          "id": "6b2566630de8f76320ea25d6",
          "defaultProbability": 0.02837226253599447,
          "riskCategory": "LOW",
          "thresholds": {
            "medium": 0.15,
            "high": 0.4
          },
          "modelVersion": "random_forest-20261218-fd44db55",
          "modelType": "random_forest",
          "topFactors": [
            {
              "feature": "projectedObligationRatio",
              "label": "Projected obligation ratio (existing + new installment, vs income)",
              "value": 0.22222222222222224,
              "contribution": -0.0577900694970457,
              "direction": "DECREASES_RISK",
              "imputed": false
            },
            {
              "feature": "installmentToIncomeRatio",
              "label": "Estimated installment-to-income ratio",
              "value": 0.1388888888888889,
              "contribution": -0.04875393662039255,
              "direction": "DECREASES_RISK",
              "imputed": false
            },
            "... 3 more"
          ],
          "summary": "The model estimates a 2.8% chance of default, which is LOW risk. Factors that lowered it: Projected obligation ratio (existing + new installment, vs income) (0.22); Estimated installment-to-income ratio (0.14); Loan-to-annual-income ratio (0.14); Cash-flow variability (38/100, imputed); Requested loan amount (₹100,000). This is an estimate from synthetic training data, not a decision.",
          "imputedFeatures": [
            {
              "feature": "repaymentHistoryScore",
              "label": "Repayment history score",
              "imputedValue": 71.1,
              "source": "SimpleImputer(strategy='median') fitted on the training split (part of the model pipeline)"
            },
            {
              "feature": "incomeStability",
              "label": "Income stability score",
              "imputedValue": 62.2,
              "source": "SimpleImputer(strategy='median') fitted on the training split (part of the model pipeline)"
            },
            "... 1 more"
          ],
          "dataQualityWarnings": [
            "monthlyIncome is an estimate (revenue minus expenses), not verified income.",
            "No backend repayment records exist for this borrower, so repayment history was imputed.",
            "... 1 more"
          ],
          "inputWarnings": [],
          "assessedAt": "2026-12-18T16:59:15.023Z"
        },
        "recommendation": {
          "amount": 100000,
          "manualReviewRequired": false,
          "policy": "HACKATHON_DEMO_POLICY",
          "policyVersion": "1",
          "reason": "LOW model risk. Installment allowance 50% of estimated cash flow minus existing EMI; covers the requested amount."
        }
      }
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  },
  "message": "Request completed successfully",
  "requestId": "c66c51be-d55c-44c3-af51-fad1c0e1dc4c"
}
```

### GET /api/v1/lender/dashboard
```json
{
  "success": true,
  "data": {
    "pendingApplications": 1,
    "totalApplications": 1,
    "applicationsByStatus": {
      "PENDING_LENDER_DECISION": 1
    },
    "recentSubmissions": [
      {
        "id": "6b2566620de8f76320ea25d5",
        "loanNumber": "UF-20261218-3XW4MGRA",
        "borrowerId": "6b2566620de8f76320ea25cc",
        "product": {
          "id": "6b256662af5002b984d70b20",
          "productId": "SMALL-BIZ",
          "name": "Small Business Loan"
        },
        "requestedAmount": 100000,
        "purpose": "Working capital",
        "tenureMonths": 12,
        "applicationDate": "2026-12-18T16:59:14.909Z",
        "status": "PENDING_LENDER_DECISION",
        "monthlyIncome": 60000,
        "existingMonthlyObligations": 5000,
        "repaymentHistoryScore": null,
        "incomeStability": null,
        "cashFlowVariability": null,
        "financialSnapshot": {
          "monthlyRevenue": 150000,
          "monthlyBusinessExpenses": 90000,
          "existingMonthlyEmi": 5000,
          "estimatedMonthlyCashFlow": 60000
        },
        "cibil": {
          "score": 735,
          "source": "BORROWER_PROVIDED",
          "verificationStatus": "UNVERIFIED"
        },
        "assessmentStatus": "COMPLETED",
        "assessmentMessage": null,
        "assessmentUpdatedAt": "2026-12-18T16:59:15.037Z",
        "riskAssessmentId": "6b2566630de8f76320ea25d6",
        "assignedLenderId": null,
        "decisionId": null,
        "decision": null,
        "approvedAmount": null,
        "version": 2,
        "createdAt": "2026-12-18T16:59:14.910Z",
        "updatedAt": "2026-12-18T16:59:15.046Z"
      }
    ],
    "requestedAmount": {
      "total": 0,
      "pending": 0,
      "averagePerApplication": 0
    }
  },
  "message": "Request completed successfully",
  "requestId": "fed743a7-8727-4ab1-8414-e4aec6110604"
}
```

### PATCH /api/v1/lender/applications/:loanId/decision
The lender id comes from the token. The loan must be `PENDING_LENDER_DECISION` (else 409 `INVALID_STATE_TRANSITION`).

| decision | approvedAmount | decisionNotes |
|---|---|---|
| `APPROVE` | required, whole INR > 0, ≤ requestedAmount (and ≤ `LENDER_MAX_APPROVAL_AMOUNT` if set) → else 422 `APPROVED_AMOUNT_TOO_HIGH` | required, 3-1000 chars |
| `REJECT` | not allowed (400) | required |

Request:
```json
{ "decision": "APPROVE", "approvedAmount": 75000, "decisionNotes": "Approved for a reduced starter amount" }
```
200 response:
```json
{
  "success": true,
  "data": {
    "decisionId": "6b2566630de8f76320ea25d7",
    "loanId": "6b2566620de8f76320ea25d5",
    "decision": "APPROVE",
    "approvedAmount": 75000,
    "decisionNotes": "Approved for a reduced starter amount",
    "riskAssessmentId": "6b2566630de8f76320ea25d6",
    "decidedBy": "6b2566620de8f76320ea25d0",
    "decidedAt": "2026-12-18T16:59:15.149Z",
    "status": "APPROVED"
  },
  "message": "Loan approved",
  "requestId": "13cd26fe-e59a-49c9-b663-83c29170bf68"
}
```

Second or concurrent decision → 409 (or 404 for another lender, once the loan is assigned):
```json
{
  "success": false,
  "error": {
    "code": "DECISION_ALREADY_RECORDED",
    "message": "A decision has already been recorded for this loan"
  },
  "requestId": "468bc4cd-d9ca-4613-85fb-cfeaef2f594f"
}
```

Borrower trying to decide → 403:
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient permissions"
  },
  "requestId": "0024417f-7a1a-4640-82bd-89db9c8ed5d8"
}
```

---

## How risk is computed (for display)

- The model is a Random Forest trained on **synthetic** data. It returns a default probability, a LOW/MEDIUM/HIGH band (LOW < 15%, MEDIUM < 40%, otherwise HIGH) and SHAP factors. The thresholds are unchanged from Milestone 4.
- **Model inputs:**
  - `monthlyIncome` = monthlyRevenue - monthlyBusinessExpenses. This is an estimated business cash flow, not verified income.
  - `existingMonthlyObligations` = existingMonthlyEmi.
  - `requestedAmount` and `tenureMonths` come from the application.
  - `repaymentHistoryScore`, `incomeStability` and `cashFlowVariability` have no backend data yet (there are no repayment records or financial time series). They are sent as null and filled by the model pipeline's own training-split medians. They are listed in `imputedFeatures` and flagged `imputed: true` in `topFactors`.
- **recommendation** comes from `HACKATHON_DEMO_POLICY` v1, a configurable demo affordability rule, not a banking rule:
  - Capacity = (50% of estimated cash flow - existing EMI) x tenure, with interest ignored.
  - MEDIUM risk multiplies the capacity by 0.75. HIGH risk, or no model result, gives `amount: null` (manual review).
  - The amount never exceeds the requested amount.
  - It is advisory. The lender decides.

## Environment

- **API** (`backend/api/.env`): `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `IDENTITY_SIGNING_KEY`, `FRONTEND_ORIGIN`, `ML_SERVICE_URL`, `ML_SERVICE_TOKEN`, optional `ML_TIMEOUT_MS`, `RECOMMENDATION_MAX_INSTALLMENT_RATIO`, `RECOMMENDATION_MEDIUM_RISK_FACTOR`, `LENDER_MAX_APPROVAL_AMOUNT`, `AUTH_RATE_LIMIT_MAX`.
- **ML** (`backend/ml/.env`): `ML_SERVICE_TOKEN` (same value as the API's).
- **Frontend:** only `NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1`. No secret belongs in the frontend.

## Demo limitations

- Synthetic data and model only; this is not a credit system.
- CIBIL is unverified.
- OTP is frontend-only.
- No disbursement or repayments; `APPROVED` is the end of this flow.
- Repayment history and stability are always imputed for now.

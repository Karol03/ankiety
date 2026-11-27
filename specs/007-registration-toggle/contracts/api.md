# API & UI Contracts

Closed message (constant): `We don't want you here. Get out of here.`

## GET /api/auth/registration-status (public)
200: `{ "open": boolean, "open_until": string | null, "message": string | null }`
`message` is the closed message when `open` is false, otherwise null.

## POST /api/auth/register (existing)
New failure: 403 `{ "code": "registration_closed", "message": "<closed message>", "field_errors": {} }`; no account is created. CSRF check still applies first. All other behavior unchanged (201 / 409 / 422).

## GET /api/admin/registration (admin)
200: `{ "enabled": boolean, "open": boolean, "open_until": string | null }`
401/403 for unauthenticated/non-admin.

## PUT /api/admin/registration (admin + session CSRF)
Request: `{ "enabled": boolean, "duration_minutes": integer | null }`
- `duration_minutes` 1–10080, only with `enabled: true`; otherwise 422 `validation_error`.
Response 200: same shape as GET. 401/403 for non-admin or missing CSRF.

## UI
- Admin Configuration section: "Registration" card showing Open/Closed, end time when set, an enable/disable button, and a duration input (minutes/hours) used when enabling.
- Register page: when closed (status or 403 `registration_closed`), show the message in `role="alert"` and disable submit.
- Login page: hide the register link when closed and show the message.
- Existing sign-in unaffected.

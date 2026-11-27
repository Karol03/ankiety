# Quickstart: Validation

## Prerequisites
Backend and frontend dependencies installed; seeded admin account (`backend/scripts/seed.py`).

## Automated
- Backend: `cd backend; pytest; ruff check .`
- Frontend: `cd frontend; npm test; npx tsc --noEmit; npm run build`
- E2E: `cd frontend; npx playwright test`

## Manual scenarios (see [contracts/api.md](contracts/api.md))
1. Fresh DB: `GET /api/auth/registration-status` → `open: true`; registration works.
2. Admin panel → Configuration → disable. Reload: still "Closed". Registration page shows "We don't want you here. Get out of here."; `POST /api/auth/register` → 403 `registration_closed`, no account created.
3. Existing participant can still sign in and use the survey while closed.
4. Enable with duration 1 minute → status open with `open_until`; after 1 minute status is closed and register → 403 without any admin action.
5. Non-admin/unauthenticated `PUT /api/admin/registration` → 401/403; state unchanged.
6. Load the register form while open, disable as admin, submit → closed message.

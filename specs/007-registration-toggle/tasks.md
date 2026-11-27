# Tasks: Admin Registration Toggle

**Input**: Design documents from `/specs/007-registration-toggle/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Included (plan.md and constitution principle III require unit, integration, frontend and e2e tests).

**Organization**: Grouped by user story. US1 (admin control) and US2 (visitor blocking) are both P1; US2 depends only on the foundational service, not on US1's UI.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Review existing layering in `backend/app/api/routes/auth.py`, `backend/app/api/routes/admin.py`, `backend/app/services/auth_service.py` and `backend/tests/conftest.py` to follow established conventions (error format, CSRF dependency, DB access)

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: Required by both user stories

- [X] T002 Add idempotent `CREATE TABLE IF NOT EXISTS registration_settings` (id INTEGER PK CHECK (id = 1); enabled INTEGER 0/1 default 1; open_until TEXT NULL UTC ISO-8601, only meaningful when enabled = 1, NULL = no expiry; updated_at TEXT UTC ISO-8601) and `INSERT OR IGNORE` seed `(1, 1, NULL, now)` in `backend/migrations/001_initial.sql`
- [X] T003 [P] Create Pydantic schemas in `backend/app/schemas/registration.py`: `RegistrationUpdateRequest` (`enabled: bool`, `duration_minutes: int | None` integer 1–10080, only allowed when `enabled = true`, else validation_error 422), `AdminRegistrationResponse` (`enabled`, `open`, `open_until`), `RegistrationStatusResponse` (`open`, `open_until`, `message`)
- [X] T004 Implement `backend/app/services/registration_service.py`: constant `REGISTRATION_CLOSED_MESSAGE = "We don't want you here. Get out of here."`; `get_state(conn, now)` computing `is_open = enabled = 1 AND (open_until IS NULL OR now < open_until)` lazily (no writes on expiry); `set_state(conn, enabled, duration_minutes, now)` with transitions: disable → `enabled=0, open_until=NULL`; enable without duration → `enabled=1, open_until=NULL`; enable with D minutes → `open_until = now + D`; updates `updated_at`
- [X] T005 [P] Unit tests for registration_service (default open, disable, enable no-expiry, enable with duration, expiry flips to closed at `now >= open_until`, re-enable overwrites, closed message constant) in `backend/tests/unit/test_registration_service.py`

**Checkpoint**: Service and storage ready.

---

## Phase 3: User Story 1 - Admin switches registration on or off (Priority: P1) 🎯 MVP

**Goal**: Admin sees and changes registration state (with optional duration and end time) in the Configuration section.

**Independent Test**: Sign in as admin, disable registration, reload → still "Closed"; enable with duration → end time shown; non-admin PUT refused.

### Tests for User Story 1

- [X] T006 [P] [US1] Integration tests for `GET/PUT /api/admin/registration` (200 shapes, persistence, 422 for duration with `enabled: false` or outside 1–10080, 401/403 for unauthenticated/non-admin, missing CSRF rejected, state unchanged on refusal) in `backend/tests/integration/test_admin_contract.py`
- [X] T007 [P] [US1] Frontend tests for `RegistrationControl` (shows Open/Closed, end time, toggle button, duration input converted from minutes/hours) in `frontend/tests/adminPages.test.tsx`

### Implementation for User Story 1

- [X] T008 [US1] Add `GET /admin/registration` and `PUT /admin/registration` (admin-only, session CSRF on PUT) in `backend/app/api/routes/admin.py` using registration_service and schemas
- [X] T009 [P] [US1] Add TypeScript types (`RegistrationAdminState`, `RegistrationUpdate`, `RegistrationStatus`) in `frontend/src/types/api.ts`
- [X] T010 [P] [US1] Add `getRegistration` / `updateRegistration` client functions in `frontend/src/services/adminClient.ts`
- [X] T011 [US1] Create `frontend/src/components/admin/RegistrationControl.tsx`: "Registration" card with Open/Closed state, end time when `open_until` set, enable/disable button, duration input (minutes/hours → minutes) used when enabling, confirmation of new state
- [X] T012 [US1] Render `RegistrationControl` in `frontend/src/pages/admin/AdminConfigurationPage.tsx`
- [X] T013 [US1] Playwright e2e: admin disables/enables registration and state persists after reload in `frontend/e2e/admin.spec.ts`

**Checkpoint**: Admin can control the setting independently.

---

## Phase 4: User Story 2 - Visitors are blocked while disabled (Priority: P1)

**Goal**: Registration is rejected server-side while closed; UI shows the closed message; existing users unaffected.

**Independent Test**: With registration closed, `POST /api/auth/register` → 403 `registration_closed`, no account created; register page shows message; existing user signs in.

### Tests for User Story 2

- [X] T014 [P] [US2] Integration tests in `backend/tests/integration/test_auth_contract.py`: status endpoint (open / closed with message / expired with no admin action); register → 403 `registration_closed` with `field_errors: {}` and no account created; CSRF checked first; existing user sign-in works while closed; reopened → 201
- [X] T015 [P] [US2] Frontend tests in `frontend/tests/unit/authPages.test.tsx`: register page shows `role="alert"` closed message and disabled submit when closed or on 403 `registration_closed`; login page hides register link and shows message when closed

### Implementation for User Story 2

- [X] T016 [US2] Add public `GET /auth/registration-status` (no auth/CSRF) in `backend/app/api/routes/auth.py`
- [X] T017 [US2] Guard `POST /auth/register` in `backend/app/api/routes/auth.py` / `backend/app/services/auth_service.py`: check state inside the same `BEGIN IMMEDIATE` transaction as the account insert; return 403 `registration_closed` with the closed message; keep 201/409/422 behavior unchanged
- [X] T018 [P] [US2] Add `getRegistrationStatus` to `frontend/src/services/authClient.ts` and handle `registration_closed` error code
- [X] T019 [US2] Fetch status in `frontend/src/App.tsx` and pass to auth pages
- [X] T020 [P] [US2] Update `frontend/src/pages/auth/RegisterPage.tsx`: closed message in `role="alert"`, disable submit, also handle 403 on submit
- [X] T021 [P] [US2] Update `frontend/src/pages/auth/LoginPage.tsx`: hide register link and show closed message when closed
- [X] T022 [US2] Playwright e2e in `frontend/e2e/auth.spec.ts`: closed registration shows message and blocks sign-up; existing participant still signs in; form loaded while open then disabled → submit shows closed message

**Checkpoint**: Both stories work together.

---

## Phase 5: Polish & Cross-Cutting

- [X] T023 Run `cd backend; pytest; ruff check .`
- [X] T024 Run `cd frontend; npm test; npx tsc --noEmit; npm run build`
- [X] T025 Run `cd frontend; npx playwright test`
- [X] T026 Walk through manual scenarios in `specs/007-registration-toggle/quickstart.md`

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 (T002 → T004; T003 parallel; T005 after T004) → US1 and US2 (parallel after Phase 2) → Polish.
- US1: T008 needs T003/T004; T011 needs T009/T010; T012 needs T011; T013 last.
- US2: T017 needs T004; T019–T021 need T018; T022 last.
- Both stories touch no common files except none beyond `api.ts` types (T009 before T018 if sequential).

## Parallel Examples

- Foundational: T003 and T005 alongside T002/T004.
- US1: T006, T007, T009, T010 together.
- US2: T014, T015 together; then T020, T021 together.

## Implementation Strategy

1. MVP: Phases 1–2 + US1 (admin control), validate.
2. Add US2 (enforcement + visitor UI); since US1 alone does not block sign-ups, ship both together.
3. Polish and run full verification.

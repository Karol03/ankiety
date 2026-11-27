---

description: "Task list for Survey Collection Panel implementation"
---

# Tasks: Survey Collection Panel

**Input**: Design documents from `/specs/001-survey-collection-panel/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/api-contract.md`, and `quickstart.md`

**Organization**: Tasks are grouped by user story so each story can be implemented
and tested as an independently demonstrable increment.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the frontend, backend, shared contract, and developer tooling
described in `plan.md`.

- [X] T001 Create the `backend/`, `frontend/`, `shared/`, and test directory structure from `specs/001-survey-collection-panel/plan.md`
- [X] T002 Initialize Python 3.12 backend dependencies and scripts in `backend/pyproject.toml`
- [X] T003 Initialize React, TypeScript, and Vite frontend dependencies and scripts in `frontend/package.json`
- [X] T004 [P] Configure backend formatting, linting, type checking, and pytest settings in `backend/pyproject.toml`
- [X] T005 [P] Configure Vite, TypeScript, frontend linting, and test settings in `frontend/vite.config.ts`, `frontend/tsconfig.json`, and `frontend/package.json`
- [X] T006 [P] Add documented local environment defaults and ignored database/session paths in `backend/.env.example`, `frontend/.env.example`, and `.gitignore`
- [X] T007 [P] Configure OpenAPI-to-TypeScript type generation in `shared/generated-api-types/README.md` and `frontend/package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement infrastructure required by every user story.

**CRITICAL**: No user story implementation is complete until this phase is finished.

- [X] T008 Create the SQLite migration/bootstrap mechanism and base schema in `backend/migrations/001_initial.sql`
- [X] T009 Configure SQLite connections with WAL mode, per-connection foreign keys, bounded busy timeout, and runtime version validation in `backend/app/db/connection.py`
- [X] T010 [P] Implement account and session persistence models with the data-model rules in `backend/app/models/account.py`
- [X] T011 [P] Implement survey page and question persistence models with the data-model rules in `backend/app/models/survey.py`
- [X] T012 [P] Implement page submission and response snapshot persistence models with the exact invariants `UNIQUE(participant_id, page_id)`, immutable snapshots, and atomic submission writes in `backend/app/models/submission.py`
- [X] T013 Implement Argon2id password hashing, random expiring sessions, session rotation, revocation, and CSRF token handling in `backend/app/auth/service.py`
- [X] T014 Implement authenticated-account and administrator-role dependencies for every protected backend route in `backend/app/api/dependencies.py`
- [X] T015 Implement FastAPI application startup, `/api` routing, structured JSON errors, and no-cache headers for survey pages and submissions in `backend/app/main.py` and `backend/app/api/errors.py`
- [X] T016 Create the shared frontend API client, generated contract type entrypoint, and explicit handling for `401`, `403`, `409`, `422`, and `503` in `frontend/src/services/apiClient.ts` and `shared/generated-api-types/index.ts`
- [X] T017 Create frontend route structure, mobile participant viewport guard, common loading/error states, and role-aware navigation in `frontend/src/App.tsx`, `frontend/src/components/MobileOnlyGuard.tsx`, and `frontend/src/components/AppShell.tsx`
- [X] T018 Add deterministic seed data for ordered survey pages and an administrator account without self-service administrator registration in `backend/scripts/seed.py`
- [X] T019 [P] Add foundational database, authentication helper, and authorization fixtures in `backend/tests/conftest.py`
- [X] T020 [P] Add frontend test helpers for API responses, authenticated routes, and mobile viewport rendering in `frontend/tests/testUtils.tsx`

**Checkpoint**: Foundation ready; user story work can proceed with isolated fixtures.

---

## Phase 3: User Story 1 - Register and Sign In (Priority: P1) 🎯 MVP

**Goal**: Participants can register, sign in, sign out, and reach their current
survey destination without any password recovery flow.

**Independent Test**: Register a new participant, sign in with valid credentials,
confirm the first/current survey destination opens, verify invalid credentials are
reported, and verify no recovery option is present.

### Tests for User Story 1

- [X] T021 [P] [US1] Add authentication contract tests for register, login, logout, current-account, duplicate identifier, invalid credentials, and absent recovery endpoint in `backend/tests/integration/test_auth_contract.py`
- [X] T022 [P] [US1] Add authentication service unit tests for identifier normalization, password hashing, session rotation/revocation, expiry, CSRF validation, and disabled accounts in `backend/tests/unit/test_auth_service.py`
- [X] T023 [P] [US1] Add frontend tests for registration, login validation, authentication errors, logout, and the absence of password recovery controls in `frontend/tests/unit/authPages.test.tsx`

### Implementation for User Story 1

- [X] T024 [US1] Implement participant account creation with required normalized unique identifiers and non-returned password hashes in `backend/app/services/account_service.py`
- [X] T025 [US1] Implement login, logout, current-account, and next-destination services using revocable server-side sessions in `backend/app/services/auth_service.py`
- [X] T026 [US1] Implement `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` with the documented request, response, and error contracts in `backend/app/api/routes/auth.py`
- [X] T027 [US1] Implement registration and sign-in forms with field validation, user-facing errors, and no password recovery route in `frontend/src/pages/auth/RegisterPage.tsx`, `frontend/src/pages/auth/LoginPage.tsx`, and `frontend/src/pages/auth/authRoutes.tsx`
- [X] T028 [US1] Connect frontend authentication state to session cookies, current-account loading, logout, and role-aware redirects in `frontend/src/services/authClient.ts` and `frontend/src/App.tsx`
- [X] T029 [US1] Add mobile-browser end-to-end coverage for registration, sign-in, invalid credentials, logout, and the absent recovery flow in `frontend/e2e/auth.spec.ts`

**Checkpoint**: User Story 1 is independently demonstrable as the MVP authentication
slice and can route a participant to the server-selected survey destination.

---

## Phase 4: User Story 2 - Complete the Survey Sequentially (Priority: P1)

**Goal**: Participants answer the server-selected page, submit once, advance only
after a committed save, resume incomplete work, and can never edit submitted pages.

**Independent Test**: Use a seeded authenticated participant fixture, complete a page,
verify the next page opens, attempt navigation/history/edit/retry, resume after
sign-in, complete the final page, and verify completion is terminal.

### Tests for User Story 2

- [X] T030 [P] [US2] Add survey contract tests for progress, current-page retrieval, page submission, completion, validation errors, stale revisions, and conflict statuses in `backend/tests/integration/test_survey_contract.py`
- [X] T031 [P] [US2] Add progression unit tests for earliest incomplete page, ordered questions, final completion, inactive pages, and required response validation in `backend/tests/unit/test_progression_service.py`
- [X] T032 [P] [US2] Add submission transaction tests for atomic response snapshots, immutable pages, `UNIQUE(participant_id, page_id)`, idempotent same-payload retries, conflicting idempotency keys, and no advancement after failed saves in `backend/tests/integration/test_submission_transactions.py`
- [X] T033 [P] [US2] Add concurrent duplicate-submission and SQLite lock-handling tests for approximately 12 concurrent users in `backend/tests/concurrency/test_submissions.py`
- [X] T034 [P] [US2] Add frontend tests for question rendering, required-response errors, submit loading state, failed-save state, locked pages, and completion state in `frontend/tests/surveyPages.test.tsx`

### Implementation for User Story 2

- [X] T035 [US2] Implement earliest-incomplete-page resolution and ordered question retrieval in `backend/app/services/progression_service.py`
- [X] T036 [US2] Implement the page submission transaction with `BEGIN IMMEDIATE`, page revision checks, required response validation, immutable response snapshots, idempotency handling, and atomic commit in `backend/app/services/submission_service.py`
- [X] T037 [US2] Implement `GET /api/survey/progress`, `GET /api/survey/pages/{page_id}`, and `POST /api/survey/pages/{page_id}/submissions` with the documented `409` and `503` behavior in `backend/app/api/routes/survey.py`
- [X] T038 [US2] Implement question field rendering, requiredness validation, mobile-only participant layout, and read-only/completed states in `frontend/src/pages/survey/SurveyPage.tsx`, `frontend/src/components/survey/QuestionField.tsx`, and `frontend/src/components/survey/SurveyStatus.tsx`
- [X] T039 [US2] Implement submission client idempotency keys, server-selected navigation, reload/resume behavior, and browser-history protection in `frontend/src/services/surveyClient.ts` and `frontend/src/pages/survey/surveyRoutes.tsx`
- [X] T040 [US2] Add mobile-browser end-to-end coverage for sequential pages, failed submission, resume, browser history, duplicate retry, final completion, and non-mobile viewport messaging in `frontend/e2e/survey.spec.ts`

**Checkpoint**: User Stories 1 and 2 provide the complete participant MVP with
server-enforced irreversible submissions.

---

## Phase 5: User Story 3 - Configure Survey Questions (Priority: P2)

**Goal**: Administrators can add validated questions to existing survey pages while
historical participant response snapshots remain unchanged.

**Independent Test**: Authenticate as an administrator, list pages, add a valid
question, verify it appears for an eligible participant, reject invalid assignments,
and verify participant access to admin routes is denied.

### Tests for User Story 3

- [X] T041 [P] [US3] Add administrator contract tests for page listing, question creation, validation failures, role denial, and page revision updates in `backend/tests/integration/test_admin_contract.py`
- [X] T042 [P] [US3] Add administrator service tests for prompt validation, response-format validation, requiredness, positive position, existing-page assignment, and historical snapshot preservation in `backend/tests/unit/test_admin_service.py`
- [X] T043 [P] [US3] Add frontend tests for page selection, question validation, successful creation, administrator errors, and participant denial state in `frontend/tests/adminPages.test.tsx`

### Implementation for User Story 3

- [X] T044 [US3] Implement administrator page listing and question creation with non-empty prompts, validated response formats, requiredness, positive positions, existing-page assignment, and page revision increments in `backend/app/services/admin_service.py`
- [X] T045 [US3] Implement `GET /api/admin/pages` and `POST /api/admin/questions` with administrator-role enforcement and documented `403`/`422` responses in `backend/app/api/routes/admin.py`
- [X] T046 [US3] Implement administrator page and add-question views with validated prompt, response configuration, requiredness, and page assignment fields in `frontend/src/pages/admin/AdminQuestionsPage.tsx` and `frontend/src/pages/admin/adminRoutes.tsx`
- [X] T047 [US3] Add mobile/browser end-to-end coverage for administrator question placement, participant visibility for unsubmitted pages, historical response preservation, and participant denial in `frontend/e2e/admin.spec.ts`

**Checkpoint**: All user stories are independently demonstrable with the seeded
accounts and survey pages.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Complete verification, security, operations, and maintainability work
across the implemented stories.

- [X] T048 [P] Generate and validate TypeScript API types from the backend OpenAPI schema in `shared/generated-api-types/` and `frontend/src/types/`
- [X] T049 [P] Add authentication rate limiting, secure cookie flags, CSRF regression coverage, and response-cache regression coverage in `backend/app/auth/` and `backend/tests/security/test_auth_security.py`
- [X] T050 [P] Add SQLite online backup and restore command plus verification tests in `backend/app/db/backup.py` and `backend/tests/integration/test_backup_restore.py`
- [X] T051 [P] Add performance coverage for approximately 12 concurrent submissions and the five-second advancement target in `backend/tests/concurrency/test_submission_performance.py`
- [X] T052 Run all commands and manual scenarios from `specs/001-survey-collection-panel/quickstart.md`, recording any environment-specific limitations in `specs/001-survey-collection-panel/quickstart.md`
- [X] T053 Review changed modules for duplicated logic, explicit error handling, type safety, and constitution compliance in `backend/`, `frontend/`, and `shared/`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies; establishes project tooling and directories.
- **Phase 2 (Foundational)**: Depends on Phase 1 and blocks all story phases.
- **Phase 3 (US1)**: Depends on Phase 2; delivers the MVP authentication slice.
- **Phase 4 (US2)**: Depends on Phase 2 for infrastructure and uses the auth fixtures
  from US1 for the complete participant end-to-end flow. Progression and submission
  services can be developed with seeded authenticated fixtures before US1 is complete.
- **Phase 5 (US3)**: Depends on Phase 2 and can develop in parallel with US1/US2
  using administrator fixtures; its participant visibility checks integrate with US2.
- **Phase 6 (Polish)**: Depends on the desired user stories being complete.

### User Story Dependencies

- **US1 (P1)**: Foundational only; no dependency on another user story.
- **US2 (P1)**: Foundational for service development; US1 required for the full
  participant authentication-to-completion acceptance flow.
- **US3 (P2)**: Foundational for administrator service development; US2 required
  for the full historical-response preservation acceptance flow.

### Parallel Opportunities

- Phase 1 tasks T004-T007 can run in parallel after the directory task T001.
- Phase 2 model tasks T010-T012, test fixture tasks T019-T020, and frontend/backend
  work can run in parallel after database bootstrap and shared structure exist.
- Within each story, contract/unit/frontend tests marked `[P]` can be prepared in
  parallel before the corresponding implementation tasks.
- After Phase 2, US1, US2, and US3 can be assigned to separate contributors using
  seeded fixtures, with integration work synchronized at the story checkpoints.
- Phase 6 tasks T048-T051 can run in parallel before the final quickstart validation.

## Parallel Example: User Story 1

```text
T021 Authentication contract tests -> backend/tests/integration/test_auth_contract.py
T022 Authentication service tests -> backend/tests/unit/test_auth_service.py
T023 Frontend auth tests -> frontend/tests/unit/authPages.test.tsx
```

After those tests are prepared, T024-T026 can proceed on the backend while T027-T028
proceed on the frontend; T029 runs after both sides expose the authentication flow.

## Parallel Example: User Story 2

```text
T030 Survey contract tests -> backend/tests/integration/test_survey_contract.py
T031 Progression tests -> backend/tests/unit/test_progression_service.py
T032 Transaction tests -> backend/tests/integration/test_submission_transactions.py
T034 Frontend survey tests -> frontend/tests/surveyPages.test.tsx
```

T033 concurrency tests can run alongside T035-T039 once the transaction boundary is
available. T040 is the final story-level browser integration task.

## Parallel Example: User Story 3

```text
T041 Admin contract tests -> backend/tests/integration/test_admin_contract.py
T042 Admin service tests -> backend/tests/unit/test_admin_service.py
T043 Admin frontend tests -> frontend/tests/adminPages.test.tsx
```

T044-T045 can proceed in parallel with T046 after the foundational role dependency
exists; T047 validates their integrated behavior.

## Implementation Strategy

### MVP First

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1) and validate registration/sign-in independently.
3. Complete Phase 4 (US2) and validate the participant survey end to end.
4. Stop at the US2 checkpoint for the first usable MVP.

### Incremental Delivery

1. Add US3 administrator question placement after the participant MVP.
2. Complete Phase 6 security, concurrency, backup, and quickstart validation.
3. Treat each story checkpoint as a demonstrable release boundary.

## Notes

- Every task uses the required `- [ ] T###` checklist format.
- `[P]` marks only tasks that can usefully run in parallel without incomplete-file
  dependencies.
- Story labels map implementation and test tasks to the corresponding specification
  user story.
- Tests are required by the project constitution and are ordered before story
  implementation tasks.

## Phase 7: Convergence

- [X] T054 Normalize FastAPI validation, authentication, authorization, conflict, and database failure responses to the documented `{code,message,field_errors}` JSON shape per Constitution II and `contracts/api-contract.md` (contradicts)
- [X] T055 Implement response-format-aware question controls and server-side validation for every configured `response_format`, with coverage for invalid values and required answers per FR-006 and US2/AC1 (partial)
- [X] T056 Map SQLite lock and operational failures to explicit retryable `503` responses, preserve the no-advance invariant, and add lock-exhaustion coverage per the plan SQLite concurrency decision and FR-017 (partial)
- [X] T057 Make session cookie security environment-aware, add CSRF protection for unauthenticated state-changing authentication requests, and revoke prior sessions during login per the research authentication decision (contradicts)
- [X] T058 Generate the frontend API type surface from the FastAPI OpenAPI schema and replace the hand-written contract placeholder in `shared/generated-api-types/` per the plan contract decision (partial)
- [X] T059 Add the shared frontend test helpers referenced by T020 in `frontend/tests/testUtils.tsx` and use them in the authentication, survey, and administrator component tests (missing)

## Phase 8: Convergence

- [X] T060 Fix frontend unauthenticated CSRF propagation so registration and login send the `survey_auth_csrf` token obtained from `GET /api/auth/csrf`, and add browser coverage for a fresh authentication flow per US1/AC1 (contradicts)
- [X] T061 Implement response-format-aware participant controls for text, number, and choice questions, and expose response format, options, requiredness, and position configuration in the administrator panel per FR-006 and FR-014 (partial)
- [X] T062 Replace duplicated frontend API models and service signatures with imports derived from `shared/generated-api-types/openapi.ts`, preserving the documented request and response contract per the plan generated-type decision (partial)
- [X] T063 Replace frontend smoke tests with focused unit, integration, and Playwright coverage for authentication, response formats, required validation, irreversible progression, mobile-only behavior, administrator question creation, and access denial per Constitution III and T023/T034/T043 (partial)

## Phase 9: Convergence

- [X] T064 Preserve empty numeric answers as missing values instead of converting them to `0`, and reject empty required number responses before submission per FR-007 and US2/AC1 (partial)
- [X] T065 Add behavior-level frontend and Playwright coverage for successful and failed authentication, numeric and choice responses, irreversible progression, administrator question creation, and authorization denial per Constitution III and T029/T034/T040/T043/T047 (partial)

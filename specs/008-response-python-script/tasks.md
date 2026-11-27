# Tasks: Admin Python Script on Response

**Input**: Design documents from `/specs/008-response-python-script/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/admin-response-script.md, quickstart.md

**Tests**: Included, as required by plan.md (Constitution III): pytest unit/integration and Vitest.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story (US1, US2, US3)

## Path Conventions

Web app: `backend/` (FastAPI, sqlite3) and `frontend/` (React, Vite).

---

## Phase 1: Setup

- [X] T001 Review existing patterns in `backend/app/api/routes/admin.py`, `backend/app/services/participant_repository.py`, `backend/app/schemas/participants.py` and `frontend/src/components/admin/ParticipantProfile.tsx` (`require_admin`, `require_csrf`, profile payload) to follow them

---

## Phase 2: Foundational (Blocking)

**âš ï¸ CRITICAL**: Blocks all user stories

- [X] T002 Append `CREATE TABLE IF NOT EXISTS response_scripts` to `backend/migrations/001_initial.sql`: `response_id TEXT PRIMARY KEY` REFERENCES `response_snapshots(id)` `ON DELETE CASCADE`; `content TEXT NOT NULL` (1â€“5,000 chars, not whitespace-only, stored verbatim); `updated_at TEXT NOT NULL` (ISO-8601 UTC, set on every save)
- [X] T003 [P] Create Pydantic models in `backend/app/schemas/response_scripts.py`: `ResponseScriptIn` (`content`: 1â€“5,000 chars, whitespace-only rejected, no trimming, 422 message naming the 5,000-character limit), `ResponseScriptOut` (`response_id`, `content`, `updated_at`), `ResponseScriptRemoved` (`response_id`, `removed: true`)
- [X] T004 [P] Add script types (`ResponseScript {content, updated_at}`, `response_id`, `script: ResponseScript | null` on profile response items, save/remove result types) to `frontend/src/types/api.ts`

**Checkpoint**: Foundation ready

---

## Phase 3: User Story 1 - Attach a Script to a Response (P1) ðŸŽ¯ MVP

**Goal**: Admin attaches a script to a response and sees it with indentation preserved; non-admins are denied.

**Independent Test**: As admin, open a response without a script, save a script, reload the profile, and see it; as participant/guest the endpoint returns 401/403.

### Tests for User Story 1

- [X] T005 [P] [US1] Unit tests for validation (empty, whitespace-only, 5,000 ok, 5,001 rejected with limit message, indentation preserved) in `backend/tests/unit/test_response_script_validation.py`
- [X] T006 [P] [US1] Integration tests for `PUT /admin/responses/{response_id}/script` (200 create, 404 unknown response, 422, 401 unauthenticated, 403 non-admin, CSRF required) and profile `script` field, plus no script data in `/survey/*` or participant list payloads, in `backend/tests/integration/test_response_scripts.py`
- [X] T007 [P] [US1] Vitest for `ResponseScriptEditor` add flow (textarea, Save, shown in `<pre><code>`, `<b>x</b>` rendered literally, error shown while typed text is kept) in `frontend/tests/ResponseScriptEditor.test.tsx`

### Implementation for User Story 1

- [X] T008 [US1] Implement `save_script(response_id, content)` upsert (set `updated_at` UTC, last save wins, 404 when response missing; never execute content) in `backend/app/services/response_script_service.py`
- [X] T009 [US1] Add `response_id` and `script` (`{content, updated_at}` or `null`) via LEFT JOIN on `response_scripts` to the profile query in `backend/app/services/participant_repository.py` and `backend/app/schemas/participants.py`
- [X] T010 [US1] Add `PUT /admin/responses/{response_id}/script` (`require_admin`, `require_csrf`) in `backend/app/api/routes/admin.py`
- [X] T011 [P] [US1] Create `frontend/src/components/admin/ResponseScriptEditor.tsx` (textarea, Save, plain-text display in `<pre><code>` via React text nodes, error message, API call with CSRF)
- [X] T012 [US1] Render the editor per response in `frontend/src/components/admin/ParticipantProfile.tsx`

**Checkpoint**: US1 works independently

---

## Phase 4: User Story 2 - Edit or Remove a Script (P2)

**Goal**: Admin edits (replace) or removes a script with confirmation.

**Independent Test**: Edit and save â†’ new text replaces old; remove with confirm â†’ no script; DELETE on missing script returns 404.

### Tests for User Story 2

- [X] T013 [P] [US2] Integration tests for replace (`updated_at` refreshed), `DELETE` (200 `removed: true`, 404 missing response/script, 401/403, CSRF) in `backend/tests/integration/test_response_scripts.py`
- [X] T014 [P] [US2] Integration test that removing a participant deletes their scripts (FR-008) in `backend/tests/integration/test_response_scripts.py`
- [X] T015 [P] [US2] Vitest for edit and remove-with-confirmation in `frontend/tests/ResponseScriptEditor.test.tsx`

### Implementation for User Story 2

- [X] T016 [US2] Implement `remove_script(response_id)` (404 when absent) in `backend/app/services/response_script_service.py`
- [X] T017 [US2] Add `DELETE /admin/responses/{response_id}/script` (`require_admin`, `require_csrf`) in `backend/app/api/routes/admin.py`
- [X] T018 [US2] In `participant_repository.remove` in `backend/app/services/participant_repository.py`, explicitly delete scripts of the participant's snapshots before deleting snapshots, within the same transaction
- [X] T019 [US2] Add edit mode and Remove button with confirmation dialog to `frontend/src/components/admin/ResponseScriptEditor.tsx`

**Checkpoint**: US1 and US2 work independently

---

## Phase 5: User Story 3 - See Which Responses Have Scripts (P3)

**Goal**: Responses with scripts are visibly marked in the admin responses view (participant profile).

**Independent Test**: Attach a script to one of several responses; only that one shows the "Script" badge.

- [X] T020 [P] [US3] Vitest that only responses with a script show the "Script" badge in `frontend/tests/ParticipantProfile.test.tsx`
- [X] T021 [US3] Add "Script" badge for responses where `script` is non-null in `frontend/src/components/admin/ParticipantProfile.tsx`, updating on save/remove

**Checkpoint**: All stories functional

---

## Phase 6: Polish

- [X] T022 [P] Run `python -m pytest`, `ruff check .`, `mypy app` in `backend/`; fix issues
- [X] T023 [P] Run `npm test`, `npx tsc --noEmit`, `npm run build` in `frontend/`; fix issues
- [X] T024 Walk through manual scenarios in `specs/008-response-python-script/quickstart.md`

---

## Dependencies & Execution Order

- Setup â†’ Foundational (T002â€“T004) â†’ US1 â†’ US2 â†’ US3 â†’ Polish.
- US2 reuses the editor and routes from US1 (same files); US3 depends on T009 (profile `script` field) and T012.
- Within a story: tests first (must fail), then service â†’ route â†’ UI.
- T008â€“T010, T016â€“T018 touch shared backend files; run sequentially.

## Parallel Examples

- Foundational: T003 and T004 together.
- US1 tests: T005, T006, T007 together; then T011 in parallel with T008â€“T010.
- Polish: T022 and T023 together.

## Implementation Strategy

- **MVP**: Phases 1â€“3 (attach and display a script, admin-only). Validate, then add US2, then US3.
- Commit after each task or logical group.

## Phase 7: Convergence

- [X] T025 Remove unused `headers` variables (ruff F841) at lines 39 and 60 of `backend/tests/integration/test_response_scripts.py` per Constitution IV (partial)
- [X] T026 Add type annotations to the `db` parameter of `_response_exists` in `backend/app/services/response_script_service.py` (mypy no-untyped-def) per Constitution IV (partial)


## Phase 8: Convergence

- [X] T027 Fix import ordering (ruff I001) in ackend/app/api/routes/admin.py introduced by the esponse_scripts / esponse_script_service imports per Constitution IV (partial)
- [X] T028 Run uff format on ackend/app/services/response_script_service.py (stray double space in _response_exists signature, long lines) per Constitution IV (partial)
- [X] T029 Add dict[str, Any] type arguments to the new PUT/DELETE script routes' session parameters and return types in ackend/app/api/routes/admin.py (mypy type-arg) per Constitution IV (partial)

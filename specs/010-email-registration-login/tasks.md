# Tasks: Registration with Name, Username and Password

**Input**: `specs/010-email-registration-login/` (plan.md, spec.md, research.md, data-model.md, contracts/auth-register.md, quickstart.md)

**Tests**: Included. The plan (Constitution III) requires unit, integration and frontend tests.

**Note**: plan.md diverges from spec.md (username instead of email, name uniqueness, zxcvbn). Tasks follow plan.md, research.md, data-model.md and the contract. Spec user stories are mapped as: US1 = register with name/username/password (validation), US2 = log in with username and password (unchanged `identifier` login, must keep working).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Add `names-dataset` and `zxcvbn` to dependencies in `backend/pyproject.toml` and install with `pip install -e ".[dev]"`
- [X] T002 [P] Create migration `backend/migrations/002_account_name.sql` with `ALTER TABLE accounts ADD COLUMN name TEXT;`, `ALTER TABLE accounts ADD COLUMN name_normalized TEXT;` and `CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_name_normalized ON accounts(name_normalized) WHERE name_normalized IS NOT NULL;`

---

## Phase 2: Foundational (blocking)

- [X] T003 Verify the existing migration runner applies `002_account_name.sql` on app start (check the runner in `backend/app` and the migration test setup in `backend/tests`); fix the runner only if it does not pick up the new file
- [X] T004 [P] Add `normalize_name(name: str) -> str` (trim + `casefold()`) helper in `backend/app/auth/service.py`
- [X] T005 [P] Create `backend/app/services/credential_validation.py` with a lazily-created, module-cached `NameDataset` accessor (`_get_name_dataset()`), so tests can monkeypatch it with a small stub

**Checkpoint**: migration, helper and validator module skeleton ready.

---

## Phase 3: User Story 1 - Register with name, username and password (P1) ?? MVP

**Goal**: `POST /auth/register` accepts `name`, `identifier` (username), `password` and enforces the validation rules and error codes from the contract.

**Independent Test**: Run the quickstart manual scenarios 1–4 and 6: valid registration returns 201 with `{id, identifier, name, role}`; invalid name, duplicate name, duplicate username and weak password return the contract's status/code/message.

### Tests for User Story 1

- [X] T006 [P] [US1] Unit tests in `backend/tests/unit/test_credential_validation.py` (names-dataset stubbed via monkeypatch): letters-only check (`An3a`, empty, whitespace ? invalid), name unknown to dataset ? invalid, known first or last name ? valid, Unicode letters accepted, name > 100 chars rejected, zxcvbn score 0–1 (`password123`) rejected, score = 2 passphrase accepted, name/username passed as `user_inputs`
- [X] T007 [P] [US1] Extend `backend/tests/integration/test_auth_contract.py`: 201 body shape; 422 `validation_error` for missing/empty fields and password < 8 or > 72; 422 `invalid_name` "Please enter a valid name"; 409 `name_exists` "This name already exists" (case-insensitive, e.g. `Anna` vs `anna`); 409 `identifier_exists` "This username is already registered"; 422 `weak_password` "The provided password is already in use"; 403 `registration_closed` still first; error ordering per research R3a; password never in responses; double submit creates exactly one account

### Implementation for User Story 1

- [X] T008 [US1] Implement `validate_name(name)` in `backend/app/services/credential_validation.py`: trim, require match `^[^\W\d_]+$` and max 100 chars, then `NameDataset().search(name)` with first_name or last_name non-null (query normalized to title case); raise `APIError(422, "invalid_name", "Please enter a valid name")`
- [X] T009 [US1] Implement `validate_password_strength(password, name, username)` in `backend/app/services/credential_validation.py`: `zxcvbn(password, user_inputs=[name, username])["score"]`, score 0 or 1 ? `APIError(422, "weak_password", "The provided password is already in use")` (depends on T008 file)
- [X] T010 [US1] Update `RegisterRequest` in `backend/app/schemas/auth.py`: required `name` (trimmed, non-empty, max 100), `identifier`, `password` (length 8–72); keep `identifier` trimmed + lowercased
- [X] T011 [US1] Update `create_participant(name, identifier, password)` in `backend/app/services/account_service.py`: registration-closed check first, then name letters/dataset (T008), name_normalized duplicate pre-check ? 409 `name_exists` "This name already exists", identifier duplicate ? 409 `identifier_exists`, then password strength (T009); store `name` and `name_normalized` (via `normalize_name`) inside the existing immediate transaction; map `IntegrityError` on `idx_accounts_name_normalized` to `name_exists` and on identifier to `identifier_exists`
- [X] T012 [US1] Update the register route in `backend/app/api/routes/auth.py` to use `RegisterRequest`, pass `name`, and return 201 with `{id, identifier, name, role: "participant"}`
- [X] T013 [US1] Warm up the name dataset at app startup (lazy load once) in the FastAPI startup/lifespan in `backend/app/main.py` (verify file name) without failing startup if unavailable in tests
- [X] T014 [P] [US1] Add a required `name` field and display the server `message` for `invalid_name`, `name_exists`, `identifier_exists`, `weak_password` in `frontend/src/pages/auth/RegisterPage.tsx`; relabel `identifier` as username; send `name` in the register request (update the API client/types under `frontend/src` if the request type lives there)
- [X] T015 [P] [US1] Extend `frontend/tests/unit/authPages.test.tsx`: name field required, request includes `name`, server error messages rendered

**Checkpoint**: Registration works end to end and is independently testable.

---

## Phase 4: User Story 2 - Log in with username and password (P1)

**Goal**: Login with `identifier` + password is unchanged and works for newly registered accounts and for legacy accounts with NULL name.

**Independent Test**: Quickstart scenario 5.

- [X] T016 [US2] Add integration tests in `backend/tests/integration/test_auth_contract.py`: register then log in with username/password succeeds; wrong password and unknown username return the same generic invalid-credentials error; a legacy account with NULL `name`/`name_normalized` can still log in and two NULL-name accounts coexist (partial unique index)
- [X] T017 [US2] Fix any regression in `backend/app/api/routes/auth.py` / `backend/app/auth/service.py` surfaced by T016 (no change expected; confirm login contract untouched)

**Checkpoint**: Both stories work independently.

---

## Phase 5: Polish & Cross-Cutting

- [X] T018 [P] Update `specs/010-email-registration-login/spec.md` (or run `/speckit-clarify`) to reflect username identifier, name uniqueness and zxcvbn rules so spec, plan and contract agree
- [X] T019 Run `ruff check .`, `mypy app` and `pytest tests/unit/test_credential_validation.py tests/integration/test_auth_contract.py` in `backend/`
- [X] T020 Run `npx tsc --noEmit` and `npx vitest run tests/unit/authPages.test.tsx` in `frontend/`
- [X] T021 Walk through `specs/010-email-registration-login/quickstart.md` manual scenarios 1–6 and confirm outcomes match the contract

---

## Dependencies & Execution Order

- Phase 1 ? Phase 2 ? US1 ? US2 ? Polish.
- T008 ? T009 (same file) ? T011 ? T012; T010 before T011/T012; T013 after T005.
- T006/T007 written first and expected to fail until T008–T012 are done.
- US2 depends on US1 registration (T012) for its register-then-login test only.
- T014/T015 depend on the contract only; can run in parallel with backend work.

## Parallel Opportunities

- T001 ? T002; T004 ? T005.
- T006 ? T007 ? T010; T014 ? T015 alongside backend T008–T012.

```text
Task: "Unit tests in backend/tests/unit/test_credential_validation.py"
Task: "Integration tests in backend/tests/integration/test_auth_contract.py"
Task: "RegisterPage name field in frontend/src/pages/auth/RegisterPage.tsx"
```

## Implementation Strategy

- **MVP**: Phases 1–3 (US1). Validate with T019/T020 and quickstart scenarios 1–4, 6.
- Then US2 regression coverage, then polish and spec reconciliation.

## Notes

- Spec FR-009 ("name need not be unique") is superseded by the plan; resolve in T018.
- The `weak_password` message text is verbatim from the directive and flagged for product review.


## Phase 6: Convergence

- [X] T022 Rewrite spec.md user stories, acceptance scenarios, FR-001..FR-008, SC-001..SC-005, entities and assumptions to use username (not email) and add name-uniqueness, names-dataset and zxcvbn rules, so spec agrees with plan and the implemented code (T018 only added a FR-009 note) per FR-001/FR-003/FR-004/US1/US2 (partial)


## Phase 7: Convergence

- [X] T023 CRITICAL: Make `ruff check` and `mypy` pass for feature files (`backend/app/services/credential_validation.py`, `account_service.py`, `app/auth/service.py`, `app/main.py`): fix import sorting and `datetime.UTC`, add `dict[str, Any]` return type, install `types-zxcvbn` / add mypy override for untyped `names_dataset`, and log instead of silently swallowing the warm-up exception in `main.py` per Constitution IV (contradicts)
- [X] T024 Add `required` to the password input in `frontend/src/pages/auth/RegisterPage.tsx` and extend its unit test so all three fields are required per FR-002 / US1/AC2 (partial)
- [X] T025 Add frontend tests in `frontend/tests/unit/authPages.test.tsx` verifying `onRegister` receives `name` and that server error messages (`invalid_name`, `name_exists`, `identifier_exists`, `weak_password`) render per US1/AC3-AC6 and Constitution III (partial)


## Phase 8: Convergence

- [X] T026 Add a maximum length (e.g. 100) to `identifier` in `RegisterRequest` (`backend/app/schemas/auth.py`) with an integration test in `backend/tests/integration/test_auth_contract.py`, so very long usernames are rejected with a clear validation message per spec Edge Cases (partial)

---

description: "Task list for meaningful survey fields"
---

# Tasks: Meaningful Survey Fields

**Input**: Design documents from `/specs/012-meaningful-fields/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md`

**Tests**: Included because the specification requires scripted validation,
contract preservation, and regression/browser coverage.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the local Polish-name source and validation fixtures without
changing application behavior.

- [X] T001 [P] Record the upstream `imiona_polskie.csv` source, `imie` column, normalization rules, and update procedure in `backend/scripts/build_name_index.py`
- [X] T002 Generate the UTF-8 one-name-per-line Polish first-name index from `backend/scripts/build_name_index.py` into `backend/app/data/polish_first_names.txt`, trimming blanks and removing duplicates
- [X] T003 [P] Add representative response-format, Polish-name, and login-error fixtures in `backend/tests/conftest.py`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Align shared schemas, validation boundaries, error localization, and
frontend types before user-story implementation.

**CRITICAL**: No user-story work can begin until this phase is complete.

- [X] T004 Update response-format schemas in `backend/app/schemas/survey.py` to enforce the documented `text`, `number`, `choice`, `list-choose`, and `scale` shapes, including `max_length` 1–10000, finite inclusive number bounds, nonblank case-insensitively unique units (max 64 characters each, max 10), nonblank options, and `scale.min < scale.max`
- [X] T005 Extend shared response validation in `backend/app/services/response_validation.py` to reject required whitespace-only text, non-finite/out-of-range numbers, unconfigured units/options, invalid scale values, and invalid typed payloads without silent coercion
- [X] T006 [P] Add Polish translations for all new configuration and submission validation messages in `backend/app/api/messages.py` while preserving existing machine-readable error codes
- [X] T007 [P] Align response-format TypeScript types and helper functions in `frontend/src/types/api.ts` and `frontend/src/components/survey/responseFormats.ts` with the backend constraints and multi-unit numeric value shape
- [X] T008 [P] Add foundational schema and validation regression tests in `backend/tests/unit/test_response_validation.py` for every supported format and each documented boundary/edge case
- [X] T009 [P] Add API contract assertions for the response-format shapes and Polish validation envelope in `backend/tests/integration/test_survey_contract.py`

**Checkpoint**: Shared contracts and validation rules are executable on the backend
and represented in the frontend.

---

## Phase 3: User Story 1 - Configure Meaningful Questions (Priority: P1) 🎯 MVP

**Goal**: Administrators can create and edit all five response formats with only
relevant settings, actionable validation, and persisted constraints.

**Independent Test**: Configure one valid text, number, choice, searchable-list,
and scale question, save each, reopen them, and verify all constraints and authored
labels remain unchanged.

### Tests for User Story 1

- [X] T010 [P] [US1] Add administrator contract tests for valid and invalid response-format configurations in `backend/tests/integration/test_admin_contract.py`
- [X] T011 [P] [US1] Add administrator page tests for format-specific controls and validation feedback in `frontend/tests/adminPages.test.tsx`
- [X] T012 [P] [US1] Add Playwright coverage for creating, editing, saving, and reopening all five response formats in `frontend/e2e/admin.spec.ts`

### Implementation for User Story 1

- [X] T013 [US1] Update administrator question schemas and persistence in `backend/app/schemas/admin.py` and `backend/app/services/admin_service.py` so only the selected format's settings are stored and invalid options, units, bounds, and labels are rejected
- [X] T014 [US1] Implement format-specific administrator editors for text, number, choice, searchable-list, and scale settings in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T015 [US1] Add reusable administrator response-format editing helpers and Polish validation copy in `frontend/src/components/admin/QuestionEditor.tsx`
- [X] T016 [US1] Ensure question revisions increment and authored prompts, options, units, and endpoint labels remain unchanged when configuration is saved in `backend/app/services/admin_service.py`
- [X] T017 [US1] Connect administrator format payloads to the existing API client and display server validation errors without changing the existing API envelope in `frontend/src/services/adminClient.ts`

**Checkpoint**: User Story 1 is independently testable as the MVP.

---

## Phase 4: User Story 2 - Answer Questions with Guided Controls (Priority: P1)

**Goal**: Participants see controls and guidance appropriate to each configured
format and cannot progress with missing or invalid required answers.

**Independent Test**: Open a mixed-format survey, enter valid and invalid values,
change units, search a long list, and verify controls, labels, boundaries, and
required-field feedback.

### Tests for User Story 2

- [X] T018 [P] [US2] Add participant component tests for text limits, number bounds/units, choice options, searchable lists, scales, and required answers in `frontend/tests/surveyPages.test.tsx`
- [X] T019 [P] [US2] Add Playwright coverage for mixed-format participant completion and invalid correction guidance in `frontend/e2e/survey.spec.ts`
- [X] T020 [P] [US2] Add regression assertions for Polish labels, endpoint labels, unit selectors, and authored content preservation in `frontend/e2e/polishParticipantInterface.spec.ts`

### Implementation for User Story 2

- [X] T021 [US2] Implement format-specific participant controls, including text length behavior, numeric bounds, multi-unit selection, configured choices, searchable list options, and inclusive scale endpoints in `frontend/src/components/survey/QuestionField.tsx`
- [X] T022 [US2] Update numeric/unit and scale helper behavior in `frontend/src/components/survey/responseFormats.ts` and `frontend/src/components/survey/UnitSelect.tsx` to preserve typed values and selected units
- [X] T023 [US2] Prevent progression on missing, whitespace-only, or locally invalid required answers and identify the question/correction in `frontend/src/pages/survey/SurveyPage.tsx`
- [X] T024 [US2] Preserve authored prompt, option, unit, and endpoint text while applying Polish interface guidance in `frontend/src/i18n/pl.ts` and `frontend/src/components/survey/QuestionField.tsx`
- [X] T025 [US2] Ensure participant submission payloads retain numeric value types, selected units, question revisions, and idempotency keys in `frontend/src/services/surveyClient.ts`

**Checkpoint**: User Story 2 is independently testable through the participant
browser flow against the existing API.

---

## Phase 5: User Story 3 - Preserve Reliable Response Data (Priority: P2)

**Goal**: The server enforces the same rules for direct requests, preserves typed
responses and revisions, rejects invalid pages atomically, and keeps retries idempotent.

**Independent Test**: Submit valid and invalid direct payloads, stale revisions,
missing required values, wrong units/options, and repeat the same valid request;
inspect status, stored values, and response counts.

### Tests for User Story 3

- [X] T026 [P] [US3] Add direct-request validation and typed-value preservation tests in `backend/tests/integration/test_submission_transactions.py`
- [X] T027 [P] [US3] Add idempotency, stale-revision, partial-invalid-page, and duplicate-response tests in `backend/tests/integration/test_submission_transactions.py`
- [X] T028 [P] [US3] Add response-count, unit, missing-value, and typed-value assertions in `backend/tests/integration/test_statistics_api.py`

### Implementation for User Story 3

- [X] T029 [US3] Enforce requiredness, format validation, current question revisions, and configured option/unit membership in `backend/app/services/submission_service.py`
- [X] T030 [US3] Preserve typed response values, selected units, authored snapshots, and question revisions during persistence in `backend/app/services/submission_service.py` and `backend/app/services/participant_repository.py`
- [X] T031 [US3] Make invalid page submissions atomic and preserve existing idempotency-key behavior for identical retries in `backend/app/services/submission_service.py`
- [X] T032 [US3] Preserve distinguishable units, missing values, response counts, and typed values in administrator review/statistics paths in `backend/app/services/statistics_service.py` and `backend/app/services/statistics_repository.py`
- [X] T033 [US3] Document and preserve the survey submission error contract in `backend/app/api/routes/survey.py` and `specs/012-meaningful-fields/contracts/survey-fields.md`

**Checkpoint**: User Story 3 is independently testable through direct API calls
and administrator response review.

---

## Phase 6: Authentication, Registration, and Cross-Cutting Polish

**Purpose**: Apply the requested Polish-name source and failed-login message while
verifying all stories together.

- [X] T034 [P] Replace the `NamesDataset` fallback with the local case-insensitive Polish-name index in `backend/app/services/credential_validation.py` and remove the runtime dependency path from registration validation
- [X] T035 Update registration validation integration tests for the requested Polish-name exclusion rule, case-insensitive matching, source entries with diacritics, and unchanged `invalid_name` error envelope in `backend/tests/integration/test_auth_contract.py`
- [X] T036 Update login error mapping in `backend/app/api/routes/auth.py`, `backend/app/services/auth_service.py`, and `backend/app/api/messages.py` so failed login messages exactly follow `Nie możemy potwierdzić twojej tożsamości (<response error code>).`
- [X] T037 [P] Add frontend and backend regression coverage for the exact failed-login message and preserved error code in `frontend/e2e/auth.spec.ts` and `backend/tests/integration/test_auth_contract.py`
- [X] T038 [P] Update authentication API client fallback handling and Polish login error assertions in `frontend/src/services/apiClient.ts`, `frontend/src/services/authClient.ts`, and `frontend/tests/unit/authPages.test.tsx`
- [X] T039 Run the complete validation commands from `specs/012-meaningful-fields/quickstart.md` and record results, including backend tests/Ruff, frontend typecheck/build/unit tests, Playwright, and `git diff --check`
- [X] T040 Review all changed response-format, authentication, and registration paths against `specs/012-meaningful-fields/contracts/` and update `specs/012-meaningful-fields/quickstart.md` with final evidence

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T002 depends on T001, and T003 can run in parallel.
- **Foundational (Phase 2)**: Depends on Setup; T004–T009 block all user-story work.
- **User Story 1 (Phase 3)**: Depends on Foundational; MVP delivery target.
- **User Story 2 (Phase 4)**: Depends on Foundational and the response-format contracts from US1.
- **User Story 3 (Phase 5)**: Depends on Foundational and the persisted configuration shape from US1; it can proceed in parallel with most US2 work.
- **Authentication and Polish (Phase 6)**: Depends on Foundational; T035–T038 can run in parallel with US2/US3 after shared error contracts are stable.

### User Story Dependencies

- **US1 (P1)**: Foundational only; independently delivers administrator configuration.
- **US2 (P1)**: Foundational plus the response-format payload contract; participant controls are independently testable with fixtures.
- **US3 (P2)**: Foundational plus persisted question configuration; direct API tests can run independently of browser work.

### Within Each User Story

- Tests should be written first and fail before implementation.
- Schemas/models precede services; services precede endpoints and UI integration.
- Each checkpoint must pass before moving to the next story.

## Parallel Execution Examples

### User Story 1

```text
T010: backend/tests/integration/test_admin_contract.py
T011: frontend/tests/adminPages.test.tsx
T012: frontend/e2e/admin.spec.ts
```

### User Story 2

```text
T018: frontend/tests/surveyPages.test.tsx
T019: frontend/e2e/survey.spec.ts
T020: frontend/e2e/polishParticipantInterface.spec.ts
```

### User Story 3

```text
T026/T027: backend/tests/integration/test_submission_transactions.py
T028: backend/tests/integration/test_statistics_api.py
```

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational phases.
2. Complete User Story 1.
3. Run the independent administrator tests and validate all five saved formats.
4. Stop for MVP review before adding participant and persistence work.

### Incremental Delivery

1. Add User Story 2 and validate the participant mixed-format flow.
2. Add User Story 3 and validate direct requests, persistence, statistics, and retries.
3. Apply the authentication/name-source changes and run the complete quickstart.
4. Finish with cross-cutting review and delivery checks.

## Format Validation

All implementation tasks use the required `- [X] T###` checklist format, include file
paths, and carry `[US1]`, `[US2]`, or `[US3]` labels only inside user-story phases.
Parallel tasks are marked `[P]`.

---

## Phase 7: Convergence

- [X] T041 Document the provenance and intentional exception for the `kasia` entry, or remove the unrequested entry so `backend/scripts/build_name_index.py` is reproducible solely from the upstream `imiona_polskie.csv` source per plan: Polish first-name source (unrequested)

---

description: "Implementation tasks for the list-choose field"
---

# Tasks: List-Choose Field

**Input**: Design documents from `/specs/006-list-choose-field/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/ui.md`, and `quickstart.md`

**Organization**: Tasks are grouped by user story so each increment can be
implemented and tested independently.

## Phase 1: Setup

**Purpose**: Establish the implementation baseline without adding new
infrastructure.

- [X] T001 Confirm the existing backend/frontend test commands and identify the focused test files for the list-choose contract in `backend/tests/` and `frontend/tests/`

---

## Phase 2: Foundational Contract Support

**Purpose**: Add the shared response-format contract required by all user stories.

**⚠️ CRITICAL**: Complete this phase before implementing user-story behavior.

- [X] T002 [P] Extend the backend discriminated response-format models with `list-choose` and ordered `options` in `backend/app/schemas/survey.py`
- [X] T003 [P] Extend frontend response-format types and format helpers to recognize `list-choose` in `frontend/src/types/api.ts` and `frontend/src/components/survey/responseFormats.ts`
- [X] T004 Add shared backend format validation for a non-empty list whose labels are trimmed, non-blank, and unique case-insensitively after normalization in `backend/app/services/response_validation.py`

**Checkpoint**: The application contracts can represent and validate a
`list-choose` format, while existing formats remain unchanged.

---

## Phase 3: User Story 1 - Configure a Large Option List (Priority: P1) 🎯 MVP

**Goal**: Administrators can create and save an ordered `list-choose` question,
including an explicit choice of required or skippable behavior.

**Independent Test**: Select `list-choose` in the administrator editor, enter at
least 100 options, save and reload the question, and verify the format, order,
labels, and required flag. Try blank and duplicate labels and verify the save is
rejected with actionable errors.

### Tests for User Story 1

- [X] T005 [P] [US1] Add backend unit tests for valid, blank, duplicate, whitespace-normalized, case-insensitive, and empty `list-choose` option lists in `backend/tests/unit/test_response_validation.py`
- [X] T006 [P] [US1] Add administrator editor tests for selecting `list-choose`, entering ordered options, toggling Required, and displaying invalid-option errors in `frontend/tests/adminPages.test.tsx`
- [X] T007 [US1] Add administrator API integration coverage for saving and reloading a 100-option `list-choose` question with its order and required flag in `backend/tests/integration/test_admin_questions_api.py`

### Implementation for User Story 1

- [X] T008 [US1] Add the `list-choose` format option and ordered option-entry control to `frontend/src/pages/admin/AdminQuestionsPage.tsx`, preserving existing payload shapes for text, number, scale, and choice
- [X] T009 [US1] Add client-side blank and duplicate option validation with actionable field errors in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T010 [US1] Ensure administrator question creation accepts and persists the normalized `list-choose` format and existing `required` flag through `backend/app/schemas/admin.py`, `backend/app/api/`, and the question service used by the endpoint

**Checkpoint**: User Story 1 is independently functional and testable.

---

## Phase 4: User Story 2 - Select One Variant from the List (Priority: P1)

**Goal**: Participants can search, browse, and select exactly one option from a
bounded scrollable list, with required and optional submission behavior.

**Independent Test**: Open a survey with 100 options, filter using quick search,
select one option and then another, and submit. Verify only the latter value is
stored. Verify required empty submission is blocked and optional empty submission
is accepted.

### Tests for User Story 2

- [X] T011 [P] [US2] Add `QuestionField` unit tests for quick-search filtering, bounded list rendering, one-at-a-time selection, clearing/replacing the answer, and keyboard-operable controls in `frontend/tests/surveyPages.test.tsx`
- [X] T012 [P] [US2] Add backend submission tests for configured selections, invalid selections, required missing values, optional missing values, and exactly one persisted response in `backend/tests/integration/test_submission_api.py`
- [X] T013 [P] [US2] Add participant browser coverage for 100 options, quick search, selection replacement, required validation, optional skip, and narrow mobile keyboard access in `frontend/e2e/survey.spec.ts`

### Implementation for User Story 2

- [X] T014 [US2] Render a quick-search input and bounded scrollable native single-selection controls for `list-choose` in `frontend/src/components/survey/QuestionField.tsx`
- [X] T015 [US2] Keep search text transient, preserve the selected option in the existing answer map, and retain required/optional answer semantics in `frontend/src/pages/survey/SurveyPage.tsx`
- [X] T016 [US2] Validate `list-choose` submitted values as strings matching one configured option while allowing null/omission only for optional questions in `backend/app/services/response_validation.py` and `backend/app/services/submission_service.py`
- [X] T017 [US2] Add accessible styling for the search field, bounded option list, selected state, focus state, and supported narrow mobile widths in `frontend/src/styles/` or the existing survey stylesheet

**Checkpoint**: User Story 2 is independently functional and testable.

---

## Phase 5: User Story 3 - Preserve Existing Question Behavior (Priority: P2)

**Goal**: Existing question formats and response views continue to work, while
`list-choose` appears correctly in statistics and response processing.

**Independent Test**: Configure and answer existing text, number, scale, and
choice questions alongside a `list-choose` question; verify existing behavior,
saved formats, response processing, and list distribution statistics.

### Tests for User Story 3

- [X] T018 [P] [US3] Add regression coverage for text, number, scale, and choice configuration/rendering/validation/submission alongside `list-choose` in `frontend/tests/adminPages.test.tsx` and `frontend/tests/surveyPages.test.tsx`
- [X] T019 [P] [US3] Add statistics coverage verifying `list-choose` distributions include every configured option, including zero-count options, in `backend/tests/unit/test_statistics_service.py` and `backend/tests/integration/test_statistics_api.py`
- [X] T020 [P] [US3] Add a response-processing regression test confirming removed or invalid list options are not treated as successful submissions in `backend/tests/integration/test_submission_api.py`

### Implementation for User Story 3

- [X] T021 [US3] Summarize `list-choose` responses with the existing choice-style distribution shape in `backend/app/services/statistics_service.py`
- [X] T022 [US3] Preserve frontend response decoding, generic response display, and existing question-format branches when adding `list-choose` in `frontend/src/types/api.ts`, `frontend/src/components/survey/QuestionField.tsx`, and the relevant response-view components
- [X] T023 [US3] Preserve backend response-format compatibility and existing authorization, CSRF, revision, and submission behavior while integrating `list-choose` in `backend/app/schemas/`, `backend/app/services/`, and the affected admin API path

**Checkpoint**: All user stories are independently functional and existing
formats remain compatible.

---

## Phase 6: Polish & Cross-Cutting Validation

**Purpose**: Verify the complete feature against the constitution and quickstart.

- [X] T024 [P] Add or update focused API/UI contract documentation for `list-choose` payloads and validation errors in `specs/006-list-choose-field/contracts/ui.md`
- [X] T025 [P] Review touched modules for focused responsibilities, explicit error handling, and reuse of existing helpers in `backend/app/` and `frontend/src/`
- [X] T026 Run backend formatter, linter, type checks, and focused/full pytest coverage for the changed response, admin, submission, and statistics paths under `backend/`
- [X] T027 Run `npm test`, `npm run typecheck`, `npm run build`, and focused/full Playwright coverage from `frontend/`
- [X] T028 Run every scenario in `specs/006-list-choose-field/quickstart.md` and record any unavoidable validation limitation with its impact

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1** has no implementation dependency.
- **Phase 2** depends on Phase 1 and blocks all user stories.
- **Phase 3** depends on Phase 2 and is the MVP increment.
- **Phase 4** depends on Phase 2 and the persisted format contract from Phase 3.
- **Phase 5** depends on Phases 2–4 because it verifies compatibility and statistics.
- **Phase 6** depends on all desired user stories.

### User Story Dependencies

- **US1**: Starts after Phase 2; no dependency on another user story.
- **US2**: Starts after Phase 2; requires the administrator-created format from US1
  for end-to-end testing, but participant rendering and backend validation can be
  developed in parallel with the final US1 UI work.
- **US3**: Follows US1 and US2 for complete regression and statistics coverage.

### Within Each User Story

- Tests are written first and should fail before implementation.
- Contract/model changes precede service and UI integration.
- Core behavior precedes browser and cross-cutting validation.

## Parallel Execution Examples

### User Story 1

```text
T005 backend validation tests
T006 administrator editor tests
T007 administrator API integration tests
```

After the tests are in place, T008 and T010 can proceed in parallel when working
in separate frontend/backend files; T009 follows T008.

### User Story 2

```text
T011 QuestionField unit tests
T012 backend submission tests
T013 participant browser tests
```

After tests are prepared, T014/T015 can proceed with frontend work while T016
proceeds in the backend; T017 follows the rendered markup.

### User Story 3

```text
T018 existing-format regression tests
T019 statistics tests
T020 invalid/removed-option response test
```

T021 can proceed independently of frontend T022; T023 coordinates the final
compatibility pass after both sides are implemented.

## Implementation Strategy

### MVP First

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate administrator configuration independently.
4. Continue to Phase 4 for the participant-facing value.

### Incremental Delivery

1. Deliver the contract and administrator configuration.
2. Add searchable participant selection and submission.
3. Add statistics and regression protection.
4. Run the complete quickstart and repository quality gates.

---

## Phase 7: Convergence

- [X] T029 [US1] Add administrator question loading, editing, and update persistence for existing `list-choose` questions, including ordered option replacement and required/optional state, across `frontend/src/pages/admin/AdminQuestionsPage.tsx`, `backend/app/api/routes/admin.py`, `backend/app/services/admin_service.py`, and focused tests per FR-002 (missing)
- [X] T030 [US2] Add explicit Playwright keyboard navigation and selection/review coverage for the scrollable `list-choose` controls at a supported narrow viewport in `frontend/e2e/survey.spec.ts` per FR-010 and SC-006 (partial)


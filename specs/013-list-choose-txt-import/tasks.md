---

description: "Task list for importing list-choose options from text files"
---

# Tasks: Import Selection Options from Text Files

**Input**: Design documents from `/specs/013-list-choose-txt-import/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/,
quickstart.md

**Tests**: Included because the specification requires automated coverage for parsing,
validation, persistence, error feedback, and regression behavior.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish shared constants and test fixtures for bounded list options and
text-file import scenarios.

- [X] T001 Add shared `list-choose` option-count and option-length constants with the documented limits of 10,000 options and 256 characters per option in `backend/app/schemas/survey.py`
- [X] T002 [P] Add representative valid, blank-line, BOM, duplicate, overlong, over-count, unsupported-extension, and invalid-encoding import fixtures in `backend/tests/conftest.py`
- [X] T003 [P] Add Polish import validation messages and limit-specific translations in `backend/app/api/messages.py`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Make shared backend validation and frontend import parsing contracts
executable before implementing the user stories.

**CRITICAL**: No user story work can begin until this phase is complete.

### Tests for Foundational Work

- [X] T004 [P] Add unit tests for `list-choose` option count and 256-character option limits in `backend/tests/unit/test_response_validation.py`
- [X] T005 [P] Add contract assertions for bounded `list-choose` configuration and unchanged JSON error envelopes in `backend/tests/integration/test_admin_contract.py`
- [X] T006 [P] Add parser unit tests for line endings, BOM removal, trimming, blank-line removal, order preservation, extension checks, decoding failures, duplicates, and limits in `frontend/tests/listImport.test.ts`

### Implementation for Foundational Work

- [X] T007 Extend `ListChooseResponseFormat` and shared response validation in `backend/app/schemas/survey.py` and `backend/app/services/response_validation.py` to enforce 1–10,000 trimmed, non-blank, case-insensitively unique options with each option at most 256 characters
- [X] T008 Create the reusable text-file parser and validation helper in `frontend/src/components/admin/listImport.ts` that accepts only `.txt` files, removes one BOM, supports CRLF/LF/CR line endings, trims lines, ignores blanks, preserves order, and returns localized validation errors
- [X] T009 Align frontend list-option validation helpers in `frontend/src/components/survey/responseFormats.ts` with the shared 10,000-option and 256-character limits

**Checkpoint**: Shared list limits and deterministic text parsing are covered by
automated tests and ready for administrator workflows.

---

## Phase 3: User Story 1 - Populate a Selection List from a Text File (Priority: P1) 🎯 MVP

**Goal**: Administrators can import ordered options from a valid `.txt` file into a
`list-choose` question and save them through the existing question contract.

**Independent Test**: Select a valid file containing non-empty lines, verify the
trimmed ordered options in the editor, save, reopen, and use the options in a
participant list.

### Tests for User Story 1

- [X] T010 [P] [US1] Add administrator component tests for selecting a `.txt` file, displaying the selected filename, importing ordered options, and preserving blank-line removal in `frontend/tests/adminPages.test.tsx`
- [X] T011 [P] [US1] Add administrator contract coverage for saving imported ordered `list-choose` options through the existing JSON create/update request in `backend/tests/integration/test_admin_contract.py`
- [X] T012 [P] [US1] Add Playwright coverage for importing, saving, reopening, and participant-selecting a large ordered list in `frontend/e2e/admin.spec.ts` and `frontend/e2e/survey.spec.ts`

### Implementation for User Story 1

- [X] T013 [US1] Add `list-choose` file selection state, selected filename display, and import handling to `frontend/src/pages/admin/AdminQuestionsPage.tsx` using `frontend/src/components/admin/listImport.ts`
- [X] T014 [US1] Ensure a valid import replaces only the unsaved list-options draft and continues through the existing JSON save payload in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T015 [US1] Preserve imported option order and persisted question revisions through the existing create/update behavior in `backend/app/services/admin_service.py`
- [X] T016 [US1] Verify participant searchable-list rendering consumes imported options without a separate code path in `frontend/src/components/survey/QuestionField.tsx`

**Checkpoint**: User Story 1 is independently functional: a valid text file can
populate, save, reopen, and drive a participant `list-choose` field.

---

## Phase 4: User Story 2 - Receive Actionable Import Feedback (Priority: P1)

**Goal**: Administrators receive clear Polish guidance for invalid files without
losing the previous draft or saved option list.

**Independent Test**: Attempt each invalid import category and verify the specific
error, unchanged options, and continued ability to correct and save the question.

### Tests for User Story 2

- [X] T017 [P] [US2] Add administrator component tests for unsupported extensions, empty usable content, invalid encoding, duplicate options, overlong options, and over-count files in `frontend/tests/adminPages.test.tsx`
- [X] T018 [P] [US2] Add integration assertions that direct oversized or invalid `list-choose` JSON payloads receive localized validation errors in `backend/tests/integration/test_admin_contract.py`
- [X] T019 [P] [US2] Add Playwright assertions for Polish import feedback, visible correction guidance, and unchanged options after failed imports in `frontend/e2e/admin.spec.ts`

### Implementation for User Story 2

- [X] T020 [US2] Render import validation errors and correction guidance in Polish without replacing the existing options draft in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T021 [US2] Add localized messages for unsupported files, unreadable text, empty imports, duplicate options, excessive option length, and excessive option count in `frontend/src/i18n/pl.ts`
- [X] T022 [US2] Map backend schema and validation failures for list-option limits to actionable Polish messages in `backend/app/api/messages.py`
- [X] T023 [US2] Ensure changing the response format away from `list-choose` hides and resets file-import state without altering other format editors in `frontend/src/pages/admin/AdminQuestionsPage.tsx`

**Checkpoint**: User Story 2 is independently testable through invalid-file and
direct-request scenarios with recoverable Polish feedback.

---

## Phase 5: User Story 3 - Preserve Existing List Behavior (Priority: P2)

**Goal**: Imports affect only the targeted `list-choose` configuration while existing
manual editing, other formats, revisions, and submitted responses remain safe.

**Independent Test**: Update one list question after responses exist, inspect the
historical response, and verify another question format and cancelled/failed imports
are unchanged.

### Tests for User Story 3

- [X] T024 [P] [US3] Add integration tests for replacing list options while retaining submitted response values and question revision history in `backend/tests/integration/test_submission_transactions.py`
- [X] T025 [P] [US3] Add administrator regression tests confirming manual options, non-list formats, cancelled imports, and failed imports remain unchanged in `frontend/tests/adminPages.test.tsx`
- [X] T026 [P] [US3] Add end-to-end coverage for existing responses whose values are absent from a replacement option file in `frontend/e2e/survey.spec.ts`

### Implementation for User Story 3

- [X] T027 [US3] Preserve existing submitted response records and authored values when list options are updated in `backend/app/services/admin_service.py` and `backend/app/services/participant_repository.py`
- [X] T028 [US3] Keep list-option import scoped to `list-choose` and preserve existing manual option editing behavior in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T029 [US3] Preserve existing authentication, authorization, CSRF, revision, and JSON error-envelope behavior while applying the new list-option validation in `backend/app/api/routes/admin.py` and `backend/app/schemas/survey.py`

**Checkpoint**: User Stories 1–3 work together without data loss or regressions in
other question formats.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Complete documentation, accessibility, and full verification.

- [X] T030 [P] Add accessible labels, selected filename status, and keyboard-friendly error announcements for the import control in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T031 [P] Update administrator Polish copy and any shared styles needed for readable import controls and feedback at mobile and desktop widths in `frontend/src/i18n/pl.ts` and `frontend/src/styles.css`
- [X] T032 Review the implementation against `specs/013-list-choose-txt-import/contracts/` and update `specs/013-list-choose-txt-import/quickstart.md` with final verification evidence
- [X] T033 Run the complete validation commands from `specs/013-list-choose-txt-import/quickstart.md`, including backend tests/Ruff, frontend typecheck/build/unit tests, Playwright, and `git diff --check`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T002 and T003 can run in parallel with T001.
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational and is the MVP.
- **User Story 2 (Phase 4)**: Depends on Foundational and can run in parallel with US1 tests after the shared parser contract exists.
- **User Story 3 (Phase 5)**: Depends on the persisted configuration behavior from US1 and shared validation from Foundational.
- **Polish (Phase 6)**: Depends on all selected user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Foundational only; independently delivers valid file import and save.
- **User Story 2 (P1)**: Foundational only; invalid-file feedback can be tested independently.
- **User Story 3 (P2)**: Depends on the existing question persistence path and US1's import behavior, but independently verifies preservation guarantees.

### Within Each User Story

- Tests MUST be written before implementation and initially fail.
- Shared parsing and schema validation precede editor integration.
- Save behavior must remain on the existing JSON contract.
- Each checkpoint must pass before moving to the next story.

### Parallel Opportunities

- T002, T003 can run in parallel.
- T004, T005, T006 can run in parallel.
- T010, T011, T012 can run in parallel.
- T017, T018, T019 can run in parallel.
- T024, T025, T026 can run in parallel.
- T030 and T031 can run in parallel after story implementation.

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1.
4. Validate valid `.txt` import, ordered persistence, reopening, and participant
   selection independently.

### Incremental Delivery

1. Add User Story 2 for invalid-file guidance and direct-request limits.
2. Add User Story 3 for response and regression preservation.
3. Complete accessibility, responsive polish, documentation, and full validation.

## Notes

- `[P]` tasks touch different files and have no dependency on incomplete work.
- `[US1]`, `[US2]`, and `[US3]` map tasks to the corresponding specification stories.
- Every task names the file or files to change and preserves the existing JSON save path.

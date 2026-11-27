---

description: "Task list template for feature implementation"

---

# Tasks: Polish Interface Translation

**Input**: Design documents from `/specs/011-polish-interface-translation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/ui-copy.md`, `quickstart.md`

**Tests**: Included because the specification requires automated checks for visible wording, error states, API compatibility, and supported viewport presentation.

**Organization**: Tasks are grouped by user story so each story can be implemented and validated independently after the foundational copy contract is in place.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the translation inventory and terminology baseline before changing product code.

- [X] T001 Create the Polish terminology and system-copy inventory in `specs/011-polish-interface-translation/contracts/ui-copy.md`, covering authentication, participant, administrator, status, validation, error, accessibility, and document metadata terms
- [X] T002 [P] Create a baseline English system-copy inventory test in `frontend/tests/unit/systemCopyInventory.test.ts`, documenting the supported source files and excluding user-authored values from translation checks
- [X] T003 [P] Record the translation validation commands and supported mobile/desktop viewport checks in `specs/011-polish-interface-translation/quickstart.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Create shared copy and API-message conventions required by all user stories.

**⚠️ CRITICAL**: User-story implementation depends on these tasks.

- [X] T004 Create typed Polish system-copy constants and interpolation helpers in `frontend/src/i18n/pl.ts`, covering repeated labels, actions, statuses, validation terms, and accessibility text without translating authored content
- [X] T005 [P] Create stable backend message constants/helpers in `backend/app/api/messages.py`, preserving existing HTTP statuses, response fields, machine-readable error codes, and field-error structure
- [X] T006 [P] Update `frontend/src/services/apiClient.ts` to use Polish fallback messages and stable error-code handling without exposing untranslated technical details
- [X] T007 [P] Update `frontend/index.html` to set the Polish document language and title while preserving the existing application bootstrap
- [X] T008 Add focused contract tests for `frontend/src/i18n/pl.ts` and `backend/app/api/messages.py` in `frontend/tests/unit/systemCopyInventory.test.ts` and `backend/tests/integration/test_localized_messages.py`

**Checkpoint**: Shared Polish copy conventions, API message compatibility, and document metadata are ready for story implementation.

---

## Phase 3: User Story 1 - Use the participant interface in Polish (Priority: P1) 🎯 MVP

**Goal**: Participants can authenticate, navigate, answer, and submit the survey using Polish system-provided interface text.

**Independent Test**: Run authentication and participant component tests plus the participant Playwright flow at the configured mobile viewport; verify labels, actions, validation, progress, statuses, and authored values.

### Tests for User Story 1

- [X] T009 [P] [US1] Extend `frontend/tests/unit/authPages.test.tsx` and `frontend/tests/unit/registerForm.test.tsx` to assert Polish authentication labels, placeholders, accessible names, validation messages, registration-closed feedback, and preserved entered identifiers
- [X] T010 [P] [US1] Extend `frontend/tests/surveyPages.test.tsx` to assert Polish survey navigation, required-field feedback, progress/status text, response-format labels, and unchanged authored question/option content
- [X] T011 [P] [US1] Add participant end-to-end coverage in `frontend/e2e/polishParticipantInterface.spec.ts` for sign-in, registration, survey navigation, invalid input, and submission at mobile and desktop widths

### Implementation for User Story 1

- [X] T012 [P] [US1] Translate authentication and participant navigation copy in `frontend/src/pages/auth/LoginPage.tsx`, `frontend/src/pages/auth/RegisterPage.tsx`, `frontend/src/App.tsx`, `frontend/src/components/AppShell.tsx`, and `frontend/src/components/MobileOnlyGuard.tsx` using the shared Polish copy
- [X] T013 [P] [US1] Translate participant survey controls and statuses in `frontend/src/pages/survey/SurveyPage.tsx`, `frontend/src/pages/survey/surveyRoutes.tsx`, `frontend/src/components/survey/QuestionField.tsx`, `frontend/src/components/survey/SurveyStatus.tsx`, `frontend/src/components/survey/UnitSelect.tsx`, and `frontend/src/components/survey/responseFormats.ts` while preserving authored prompts, options, units, and answers
- [X] T014 [US1] Translate participant-facing authentication and submission messages in `backend/app/auth/service.py`, `backend/app/services/auth_service.py`, `backend/app/services/credential_validation.py`, `backend/app/services/submission_service.py`, `backend/app/services/progression_service.py`, `backend/app/schemas/auth.py`, `backend/app/schemas/survey.py`, and `backend/app/api/routes/survey.py`
- [X] T015 [US1] Update `backend/tests/integration/test_auth_contract.py` and `backend/tests/integration/test_statistics_api.py` to assert Polish human-readable participant messages while retaining stable status codes and machine-readable codes

**Checkpoint**: User Story 1 is independently usable and testable as the MVP.

---

## Phase 4: User Story 2 - Manage the survey in Polish (Priority: P2)

**Goal**: Administrators can manage participants, questions, registration, configuration, statistics, and scripts with Polish system copy.

**Independent Test**: Run administrator component tests and Playwright coverage for navigation, management forms, dialogs, configuration, statistics, and representative save/delete/error flows.

### Tests for User Story 2

- [X] T016 [P] [US2] Extend `frontend/tests/adminPages.test.tsx` and `frontend/tests/participants.test.tsx` to assert Polish administrator navigation, headings, labels, actions, empty states, statuses, dialogs, and accessible names
- [X] T017 [P] [US2] Extend `frontend/tests/ResponseScriptEditor.test.tsx` to assert Polish editor controls, validation, loading, success, failure, and export feedback while preserving script content
- [X] T018 [P] [US2] Add administrator end-to-end coverage in `frontend/e2e/polishAdminInterface.spec.ts` for participant management, question editing, registration control, configuration, statistics, dialogs, and desktop/mobile layout checks

### Implementation for User Story 2

- [X] T019 [P] [US2] Translate administrator shell and navigation copy in `frontend/src/pages/admin/AdminPanelPage.tsx`, `frontend/src/pages/admin/adminRoutes.tsx`, `frontend/src/pages/admin/AdminConfigurationPage.tsx`, and `frontend/src/components/admin/RegistrationControl.tsx`
- [X] T020 [P] [US2] Translate participant-management and destructive-dialog copy in `frontend/src/pages/admin/AdminParticipantsPage.tsx`, `frontend/src/pages/admin/AdminParticipantProfilePage.tsx`, `frontend/src/components/admin/ParticipantList.tsx`, `frontend/src/components/admin/ParticipantProfile.tsx`, `frontend/src/components/admin/ParticipantProgress.tsx`, and `frontend/src/components/admin/RemoveParticipantDialog.tsx`
- [X] T021 [P] [US2] Translate question, script, and statistics UI copy in `frontend/src/pages/admin/AdminQuestionsPage.tsx`, `frontend/src/pages/admin/AdminStatisticsPage.tsx`, `frontend/src/components/admin/ResponseScriptEditor.tsx`, and `frontend/src/components/admin/ParticipantProgress.tsx`
- [X] T022 [US2] Translate administrator API-generated messages in `backend/app/api/routes/admin.py`, `backend/app/services/admin_service.py`, `backend/app/services/participant_service.py`, `backend/app/services/statistics_service.py`, `backend/app/services/presentation_service.py`, `backend/app/schemas/registration.py`, and `backend/app/schemas/response_scripts.py`
- [X] T023 [US2] Update `backend/tests/integration/test_admin_contract.py`, `backend/tests/integration/test_auth_contract.py`, and relevant statistics tests to assert Polish administrator feedback without changing API status/code/field contracts

**Checkpoint**: User Stories 1 and 2 are independently usable and administrator workflows are fully Polish.

---

## Phase 5: User Story 3 - Receive consistent Polish feedback (Priority: P3)

**Goal**: Every reachable loading, empty, success, authorization, validation, error, and fallback state presents clear Polish system feedback.

**Independent Test**: Exercise representative failure and transient states through component and browser tests and confirm no unexplained English system copy remains.

### Tests for User Story 3

- [X] T024 [P] [US3] Add failure-state assertions to `frontend/tests/unit/authPages.test.tsx`, `frontend/tests/surveyPages.test.tsx`, and `frontend/tests/adminPages.test.tsx` for loading, empty, unauthorized, unavailable, failed, and successful states
- [X] T025 [P] [US3] Add a system-copy scan in `frontend/tests/unit/systemCopyInventory.test.ts` that rejects known English UI literals and allows only code identifiers, brand identifiers, user-authored content, and documented browser-native text
- [X] T026 [P] [US3] Add fallback and error-path Playwright coverage in `frontend/e2e/polishFeedbackStates.spec.ts` for missing routes, API failures, authorization failures, validation failures, empty results, and confirmation feedback
- [X] T027 [US3] Add backend message contract coverage in `backend/tests/integration/test_localized_messages.py` for authentication, authorization, validation, database-unavailable, missing-resource, and submission-conflict responses

### Implementation for User Story 3

- [X] T028 [P] [US3] Translate shared loading, empty, success, authorization, and fallback copy in `frontend/src/components/SurveyStatus.tsx`, `frontend/src/components/MobileOnlyGuard.tsx`, `frontend/src/pages/survey/SurveyPage.tsx`, `frontend/src/pages/admin/AdminPanelPage.tsx`, and `frontend/src/App.tsx`
- [X] T029 [P] [US3] Translate generic API and HTTP error messages in `backend/app/api/errors.py`, `backend/app/api/dependencies.py`, `backend/app/main.py`, and `backend/app/api/messages.py` while retaining stable error codes and diagnostic logging
- [X] T030 [US3] Replace remaining system-provided English literals across `frontend/src` and backend user-facing message paths, using `frontend/src/i18n/pl.ts` and `backend/app/api/messages.py`; explicitly leave authored content and identifiers unchanged

**Checkpoint**: All supported workflows and non-happy-path states meet the Polish UI contract.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate completeness, presentation, compatibility, and maintainability across all stories.

- [X] T031 [P] Review `frontend/src` and `frontend/index.html` for remaining system-provided English strings, accessibility names, placeholders, document metadata, and inconsistent terminology; update `specs/011-polish-interface-translation/contracts/ui-copy.md` with any newly discovered invariant
- [X] T032 [P] Run `frontend` type checking and component tests with `npm run typecheck` and `npm test -- --run`; resolve translation-related failures without changing authored-content behavior
- [X] T033 [P] Run backend contract and regression tests with `python -m pytest -q` from `backend`; update expected human-readable messages while preserving API shape/status/code assertions
- [X] T034 Run `frontend` Playwright tests with `npm run e2e` at configured mobile and desktop widths; fix clipping, overlap, inaccessible actions, or untranslated runtime states
- [X] T035 Perform fluent-Polish review of all supported participant and administrator screens and document findings in `specs/011-polish-interface-translation/quickstart.md`
- [X] T036 Run the complete quickstart validation from `specs/011-polish-interface-translation/quickstart.md` and record final evidence before delivery

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T001–T003 can begin immediately and T002/T003 can run in parallel.
- **Foundational (Phase 2)**: Depends on the copy inventory/terminology baseline; T005–T007 can run in parallel after T001, while T008 depends on T004–T007.
- **User Stories (Phases 3–5)**: Depend on the foundational checkpoint; US1 is the MVP, while US2 and US3 can proceed in parallel with US1 if separate contributors avoid shared-file conflicts.
- **Polish (Phase 6)**: Depends on the desired user stories being complete; T031–T033 can run in parallel, followed by T034–T036.

### User Story Dependencies

- **User Story 1 (P1)**: Depends only on Phase 2; no dependency on US2 or US3.
- **User Story 2 (P2)**: Depends only on Phase 2; shares the copy contract but is independently testable.
- **User Story 3 (P3)**: Depends only on Phase 2; broadens coverage over US1/US2 states but can be implemented independently after the shared conventions exist.

### Within Each User Story

- Write or extend tests before implementation tasks for that story.
- Complete shared copy changes before dependent component changes.
- Keep authored data unchanged and preserve API status/code/field contracts.
- Reach the story checkpoint before treating the story as complete.

## Parallel Opportunities

- **Setup**: T002 and T003 can run in parallel after T001.
- **Foundational**: T005, T006, and T007 can run in parallel after the terminology baseline; T008 follows them.
- **US1**: T009, T010, and T011 can run in parallel; T012 and T013 can then proceed in parallel, followed by backend work T014–T015.
- **US2**: T016, T017, and T018 can run in parallel; T019, T020, and T021 can proceed in parallel, followed by T022–T023.
- **US3**: T024–T026 can run in parallel; T028–T030 can proceed in parallel where files do not overlap, followed by T027 if backend messages are changed.
- **Final validation**: T031, T032, and T033 can run in parallel.

## Parallel Example: User Story 1

```text
Task T009: Extend frontend/tests/unit/authPages.test.tsx and frontend/tests/unit/registerForm.test.tsx
Task T010: Extend frontend/tests/surveyPages.test.tsx
Task T011: Add frontend/e2e/polishParticipantInterface.spec.ts
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 terminology inventory.
2. Complete Phase 2 shared Polish copy, API-message, and document metadata foundations.
3. Complete Phase 3 participant authentication and survey translation.
4. Run the US1 independent tests and validate mobile/desktop presentation.
5. Stop for MVP review before expanding to administrator and cross-cutting error coverage.

### Incremental Delivery

1. Deliver US1 for participant workflows.
2. Deliver US2 for administrator workflows without changing US1 contracts.
3. Deliver US3 for complete error/loading/fallback coverage.
4. Complete Phase 6 review and quickstart evidence.

### Parallel Team Strategy

1. One contributor establishes the terminology and shared copy/API conventions.
2. After Phase 2, separate contributors can implement US1, US2, and US3 with coordinated edits to shared copy files.
3. Run cross-cutting validation only after all story-specific copy changes are merged.

## Phase 7: Convergence

- [X] T037 [US1] Add participant Playwright coverage in `frontend/e2e/polishParticipantInterface.spec.ts` for sign-in, registration, survey navigation, invalid input, submission, and mobile/desktop presentation per US1/AC1–AC3 (missing)
- [X] T038 [US2] Add administrator Playwright coverage in `frontend/e2e/polishAdminInterface.spec.ts` for participant management, question editing, registration control, configuration, statistics, dialogs, and supported viewport presentation per US2/AC1–AC3 (missing)
- [X] T039 [US3] Add fallback and error-state Playwright coverage in `frontend/e2e/polishFeedbackStates.spec.ts` for missing routes, API failures, authorization failures, validation failures, empty results, and confirmation feedback per US3/AC1–AC3 (missing)
- [X] T040 [P] Remove remaining system-provided English copy, including the `required` accessibility label in `frontend/src/components/survey/QuestionField.tsx` and provider errors in `backend/app/services/openai_service.py`, then extend `frontend/tests/unit/systemCopyInventory.test.ts` to scan supported source files per FR-001 and FR-009 (partial)
- [X] T041 [P] Expand `backend/tests/integration/test_localized_messages.py` with authorization, database-unavailable, submission-conflict, and administrator validation cases while preserving status codes, response fields, and machine-readable codes per FR-003 and FR-008 (partial)
- [X] T042 [P] Add Polish survey navigation, required-field, progress/status, response-format, and authored-content preservation assertions to `frontend/tests/surveyPages.test.tsx` per US1/AC2 and T010 (missing)
- [X] T043 Run `frontend` Playwright checks at configured mobile and desktop widths, perform fluent-Polish visual review, and record clipping, overlap, accessibility, and untranslated-state findings in `specs/011-polish-interface-translation/quickstart.md` per SC-005 and FR-007 (missing)

## Phase 8: Convergence

- [X] T044 [P] Audit and localize remaining user-visible and accessibility English, including the `apiBlob` fallback in `frontend/src/services/apiClient.ts`, dynamic unit labels in `frontend/src/components/survey/QuestionField.tsx`, administrator field labels, and generated PDF labels in `backend/app/services/pdf_service.py`, then extend the source-copy checks per FR-001, FR-002, and FR-009 (partial)
- [X] T045 [P] Add backend contract coverage for database-unavailable, administrator-validation, export/PDF, and service-message paths in `backend/tests/integration/test_localized_messages.py`, preserving response statuses, fields, and machine-readable codes per FR-003 and FR-008 (partial)
- [X] T046 Perform a separate fluent-Polish manual review at the supported mobile and desktop viewports and record concrete evidence or findings in `specs/011-polish-interface-translation/quickstart.md` per SC-001 and SC-005 (partial)

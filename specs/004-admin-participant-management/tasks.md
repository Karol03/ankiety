---

description: "Task list for administrator participant management"
---

# Tasks: Admin Participant Management

**Input**: Design documents from `/specs/004-admin-participant-management/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md`

**Tests**: Included because the constitution requires automated coverage for every
new behavior and destructive data operation.

**Organization**: Tasks are grouped by user story so each increment can be
implemented and tested independently.

## Phase 1: Setup

**Purpose**: Align the feature artifacts and establish the implementation surface.

- [X] T001 Update `specs/004-admin-participant-management/spec.md` so the
  clarification is explicit: response values are visible only from an opened
  participant profile, and confirmed removal permanently deletes participant
  responses.
- [X] T002 [P] Verify `.gitignore` and `.dockerignore` continue to exclude
  local databases, caches, build output, and environment files.
- [X] T003 [P] Add participant-management test fixtures and controlled datasets
  under `backend/tests/fixtures/` for active, incomplete, completed, and removed
  participants.

## Phase 2: Foundational

**Purpose**: Establish typed contracts, transaction boundaries, and shared
authorization behavior before user-story work.

- [X] T004 Add typed participant, question-progress, profile-response, and removal
  schemas in `backend/app/schemas/participants.py` matching
  `specs/004-admin-participant-management/contracts/api.md`.
- [X] T005 Add typed participant domain models and removal result types in
  `backend/app/models/participants.py`, including `active` and `removed` states.
- [X] T006 [P] Add participant API response and error contract tests in
  `backend/tests/integration/test_participant_contract.py`.
- [X] T007 [P] Add database integrity tests proving response snapshots and page
  submissions are deleted atomically with participant removal in
  `backend/tests/unit/test_participant_deletion.py`.
- [X] T008 Implement a participant repository boundary in
  `backend/app/services/participant_repository.py` for active-list queries,
  profile queries, session revocation, and transactional response deletion.
- [X] T009 Extend authorization and structured error handling in
  `backend/app/api/routes/admin.py` and `backend/app/api/errors.py` so list,
  profile, and removal operations are administrator-only and removal requires
  CSRF protection.
- [X] T010 Add typed participant API client models and request helpers in
  `frontend/src/types/api.ts` and `frontend/src/services/adminClient.ts`.

**Checkpoint**: Contracts, repository boundaries, deletion transaction behavior,
and administrator authorization are ready for story implementation.

## Phase 3: User Story 1 - Review Participant Progress (Priority: P1) ÃƒÂ°Ã…Â¸Ã…Â½Ã‚Â¯ MVP

**Goal**: Show active participants and answered-question progress in the main
administrator workspace, while keeping raw responses out of the list.

**Independent Test**: Seed active participants with complete, incomplete, and
empty progress; open `/panel`; verify participant rows, answered/unanswered
questions, empty/loading/error states, and absence of raw response values.

### Tests for User Story 1

- [X] T011 [P] [US1] Add integration tests for active participant listing,
  answered-question progress, question revisions, empty data, and unavailable
  data in `backend/tests/integration/test_participant_api.py`.
- [X] T012 [P] [US1] Add Playwright coverage for participant list visibility,
  progress states, empty state, loading/error feedback, and list privacy in
  `frontend/e2e/participants.spec.ts`.

### Implementation for User Story 1

- [X] T013 [US1] Implement active participant progress aggregation in
  `backend/app/services/participant_service.py`, deriving answered counts and
  question states from current submissions and response snapshots.
- [X] T014 [US1] Implement `GET /api/admin/participants` in
  `backend/app/api/routes/admin.py` with refreshed context and no raw response
  values in the list payload.
- [X] T015 [US1] Add the participant list view to
  `frontend/src/pages/admin/AdminPanelPage.tsx` and create
  `frontend/src/pages/admin/AdminParticipantsPage.tsx` with explicit loading,
  empty, unavailable, and error states.
- [X] T016 [US1] Add participant progress row and question-status components in
  `frontend/src/components/admin/ParticipantList.tsx` and
  `frontend/src/components/admin/ParticipantProgress.tsx`.
- [X] T017 [US1] Add participant list navigation, request handling, and stale-data
  guards in `frontend/src/services/adminClient.ts` and
  `frontend/src/pages/admin/AdminPanelPage.tsx`.
- [X] T018 [US1] Add desktop-first table/card and narrow-window styles for
  participant identifiers, question progress, and reachable actions in
  `frontend/src/styles.css`.

**Checkpoint**: Administrators can independently review participant progress
without seeing raw responses in the list.

## Phase 4: User Story 2 - Inspect Participant Profile and Remove Participant (Priority: P1)

**Goal**: Require explicit profile selection for response visibility and provide
safe, confirmed, destructive participant removal.

**Independent Test**: Open a participant profile to view responses, cancel removal,
confirm removal, verify response deletion and revoked access, then retry removal.

### Tests for User Story 2

- [X] T019 [P] [US2] Add integration tests for profile-only response disclosure,
  unknown/removed participant handling, and profile response revision identity in
  `backend/tests/integration/test_participant_api.py`.
- [X] T020 [P] [US2] Add integration tests for atomic response deletion, session
  revocation, idempotent repeated removal, failed transaction rollback, and
  statistics exclusion in `backend/tests/integration/test_participant_removal.py`.
- [X] T021 [P] [US2] Add Playwright coverage for opening a profile, verifying
  responses are hidden before selection, confirmation/cancellation, successful
  removal, retryable failure, and already-removed feedback in
  `frontend/e2e/participants-removal.spec.ts`.

### Implementation for User Story 2

- [X] T022 [US2] Implement participant profile retrieval in
  `backend/app/services/participant_service.py`, returning raw responses only
  for an explicitly selected active participant.
- [X] T023 [US2] Implement `GET /api/admin/participants/{participant_id}` in
  `backend/app/api/routes/admin.py` with structured unavailable/not-found errors.
- [X] T024 [US2] Implement atomic participant removal in
  `backend/app/services/participant_service.py` and
  `backend/app/services/participant_repository.py`, deleting response snapshots
  and page submissions, revoking sessions, and marking the participant removed.
- [X] T025 [US2] Implement `DELETE /api/admin/participants/{participant_id}` in
  `backend/app/api/routes/admin.py` with explicit success, already-removed, and
  rollback-safe error responses.
- [X] T026 [US2] Add profile and removal state types, API calls, and error mapping
  in `frontend/src/types/api.ts` and `frontend/src/services/adminClient.ts`.
- [X] T027 [US2] Add participant profile disclosure and return flow in
  `frontend/src/pages/admin/AdminParticipantProfilePage.tsx` and
  `frontend/src/components/admin/ParticipantProfile.tsx`.
- [X] T028 [US2] Add destructive removal confirmation, cancellation, success,
  failure, duplicate-action guards, and list refresh behavior in
  `frontend/src/components/admin/RemoveParticipantDialog.tsx` and
  `frontend/src/pages/admin/AdminParticipantsPage.tsx`.
- [X] T029 [US2] Add visual styles for the profile response sections and
  irreversible-removal warning in `frontend/src/styles.css`.

**Checkpoint**: Administrators can inspect responses only after profile
selection and can permanently remove a participant with explicit confirmation.

## Phase 5: User Story 3 - Preserve Administrative Boundaries (Priority: P1)

**Goal**: Ensure participant data, profiles, and destructive actions remain
administrator-only and participant access is revoked after removal.

**Independent Test**: Attempt list, profile, and removal operations as a
participant, then verify denial and unchanged data; verify a removed participant
cannot access or submit.

### Tests for User Story 3

- [X] T030 [P] [US3] Add authorization integration tests for participant-role
  denial of list, profile, and removal endpoints, including CSRF failures, in
  `backend/tests/integration/test_participant_authorization.py`.
- [X] T031 [P] [US3] Add participant-flow regression tests proving removed
  accounts cannot resume or submit responses in
  `backend/tests/integration/test_removed_participant_access.py`.
- [X] T032 [P] [US3] Add Playwright coverage proving participants cannot see
  participant management or profile controls and removed accounts cannot continue
  in `frontend/e2e/participants-authorization.spec.ts`.

### Implementation for User Story 3

- [X] T033 [US3] Enforce removed-account access denial in
  `backend/app/auth/service.py` and participant submission guards in
  `backend/app/api/routes/survey.py`.
- [X] T034 [US3] Ensure removed participants are excluded from list, profile, and
  statistics queries in `backend/app/services/participant_service.py` and
  `backend/app/services/statistics_service.py`.
- [X] T035 [US3] Add participant-role route guards and safe fallback behavior in
  `frontend/src/App.tsx`, `frontend/src/pages/admin/AdminPanelPage.tsx`, and
  `frontend/src/pages/admin/AdminParticipantsPage.tsx`.

**Checkpoint**: Non-administrators cannot access participant management, and
removed participants cannot access or submit responses.

## Phase 6: Polish and Cross-Cutting Validation

- [X] T036 [P] Add API/UI documentation links for participant list, profile, and
  destructive removal contracts in `DEPLOYMENT.md` and
  `specs/004-admin-participant-management/quickstart.md`.
- [X] T037 [P] Add focused frontend unit tests for participant progress,
  profile disclosure, and removal dialog state in
  `frontend/tests/participants.test.tsx`.
- [X] T038 [P] Run backend formatting, Ruff, mypy, and focused pytest suites;
  resolve changed-file failures without weakening deletion or authorization
  contracts.
- [X] T039 [P] Run frontend typecheck, unit tests, production build, and
  Playwright suites; resolve regressions while preserving participant behavior.
- [X] T040 Run every validation scenario in
  `specs/004-admin-participant-management/quickstart.md`, including verification
  that removed responses no longer appear in statistics.
- [X] T041 Verify the implementation and generated artifacts against the
  specification, clarification, plan, contracts, constitution, and privacy
  constraints.

## Dependencies and Execution Order

### Phase dependencies

- Phase 1 has no prerequisites.
- Phase 2 depends on Phase 1 and blocks all user stories.
- User Stories 1, 2, and 3 depend on Phase 2.
- User Story 2 uses the participant list from User Story 1 for the profile and
  removal actions, so it follows US1 in the default sequence.
- User Story 3 validates and completes access boundaries after the participant
  operations exist.
- Phase 6 depends on all desired stories.

### Parallel execution examples

```text
Phase 1: T002 and T003 can run in parallel after T001.
Phase 2: T004, T006, T007, and T010 can run in parallel; T008/T009 follow
the contract decisions.
US1 tests: T011 and T012 can run in parallel.
US2 tests: T019, T020, and T021 can run in parallel before implementation.
US3 tests: T030, T031, and T032 can run in parallel.
Phase 6: T036, T037, T038, and T039 can run in parallel.
```

## Implementation Strategy

### MVP

1. Complete Phase 1 and Phase 2.
2. Complete User Story 1 to provide the participant list and progress view.
3. Validate the list independently before profile/removal work.

### Incremental delivery

1. Add profile disclosure and destructive removal in User Story 2.
2. Add participant and removed-account authorization coverage in User Story 3.
3. Complete cross-cutting validation and documentation.

All tasks use the required checklist format, sequential IDs, story labels for
story phases, and concrete repository paths.

## Phase 7: Convergence

- [X] T042 Add structured unavailable-state handling for participant list and
  profile database failures in `backend/app/services/participant_service.py`,
  `backend/app/api/routes/admin.py`, and
  `frontend/src/pages/admin/AdminParticipantsPage.tsx` per FR-004 (partial).
- [X] T043 Add request-generation or cancellation guards for participant
  refreshes in `frontend/src/pages/admin/AdminParticipantsPage.tsx` and cover
  stale-response prevention in `frontend/tests/participants.test.tsx` per
  FR-004 and the plan's stale-data constraint (partial).
- [X] T044 Add integration coverage for removal CSRF denial, failed-transaction
  rollback, revoked-session resume/submission denial, and statistics exclusion
  in `backend/tests/integration/test_participant_removal.py` and
  `backend/tests/integration/test_removed_participant_access.py` per FR-006,
  FR-009, and US3/AC3 (partial).
- [X] T045 Prevent stale statistics snapshots from serving deleted participant
  responses after removal in `backend/app/services/participant_repository.py`
  and `backend/app/services/statistics_service.py`, with regression coverage in
  `backend/tests/integration/test_participant_removal.py` per FR-011 and SC-007
  (partial).

- [X] T046 Add focused frontend unit coverage for participant progress,
  profile-only disclosure, removal confirmation/failure states, and duplicate
  action guards in `frontend/tests/participants.test.tsx` per Constitution III
  (partial).
- [X] T047 Add Playwright coverage for retryable removal failures, unauthorized
  participant profile/removal controls, and removed-account continuation denial
  in `frontend/e2e/participants-authorization.spec.ts` and
  `frontend/e2e/participants-removal.spec.ts` per US2/AC4 and US3/AC1Ã¢â‚¬â€œAC2
  (partial).

## Phase 8: Convergence

- [X] T048 Add a Playwright regression that models a participant session before
  removal and verifies the removed account is denied resume and submission in
  `frontend/e2e/participants-authorization.spec.ts` per US3/AC3 (partial).

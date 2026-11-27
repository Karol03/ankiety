---

description: "Task list for the luxury guest experience redesign"
---

# Tasks: Luxury Guest Experience Redesign

**Input**: Design documents from `/specs/002-luxury-guest-experience/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/ui.md`, `quickstart.md`

**Tests**: Focused Playwright assertions are included because the constitution requires automated coverage for observable behavior and the plan identifies E2E validation for this redesign.

**Organization**: Tasks are grouped by user story so each story can be implemented and validated independently after the shared foundation.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing frontend setup is sufficient without introducing new runtime dependencies.

- [X] T001 Verify the existing frontend scripts and dependencies in `frontend/package.json` support type checking, unit tests, production builds, and Playwright E2E validation without adding a styling or font dependency.
- [X] T002 [P] Verify the existing repository ignore files cover frontend build output, dependencies, environment files, Python caches, and Docker build context in `.gitignore` and `.dockerignore`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish the shared visual language and shell structure required by every guest-facing story.

**âš ï¸ CRITICAL**: User story work depends on this phase.

- [X] T003 Define the approved palette, typography stacks, spacing rhythm, bounded single-column layout, readable control defaults, and visible keyboard focus treatment in `frontend/src/styles.css`.
- [X] T004 Implement the shared private-event identity, monogram or abstract emblem, editorial caption, account metadata treatment, and sign-out action structure in `frontend/src/components/AppShell.tsx`, preserving existing logout behavior.
- [X] T005 Add semantic class names and heading/label structure needed by the shared visual contract in `frontend/src/App.tsx` without changing authentication, role selection, or survey routing behavior.

**Checkpoint**: Shared palette, typography, layout, identity, and interaction primitives are available to all guest-facing screens.

---

## Phase 3: User Story 1 - Enter a Private Dinner Invitation (Priority: P1) ðŸŽ¯ MVP

**Goal**: Make the first unauthenticated view feel like a serious, refined private invitation while keeping authentication behavior unchanged.

**Independent Test**: Open the unauthenticated flow at a narrow viewport, confirm the event identity and primary action are immediately clear, then open the registration view and verify the same hierarchy and tone.

### Tests for User Story 1

- [X] T006 [P] [US1] Add Playwright assertions for the refined sign-in and registration hierarchy, visible primary action, narrow-screen readability, and keyboard focus order in `frontend/e2e/auth.spec.ts`.

### Implementation for User Story 1

- [X] T007 [US1] Redesign the sign-in page markup with an editorial section label, invitation-oriented heading, supporting copy, clearly labeled fields, and a distinct primary action in `frontend/src/pages/auth/LoginPage.tsx`.
- [X] T008 [P] [US1] Redesign the registration page markup with the same shared hierarchy, occasional italic serif emphasis, readable password guidance, and subordinate return action in `frontend/src/pages/auth/RegisterPage.tsx`.
- [X] T009 [US1] Add long-copy wrapping, error-message, form spacing, and mobile/desktop composition rules for authentication views in `frontend/src/styles.css`.

**Checkpoint**: US1 is independently testable through sign-in and registration without changing authentication callbacks or API behavior.

---

## Phase 4: User Story 2 - Complete Guest Tasks with Confidence (Priority: P1)

**Goal**: Make the active survey, required-field feedback, loading state, and completion state clear and dignified while preserving submission behavior.

**Independent Test**: Complete the existing Playwright participant flow, verify required validation and completion, and confirm keyboard navigation reaches each question and the primary submit action.

### Tests for User Story 2

- [X] T010 [US2] Extend the participant journey assertions for visible progress context, question labels, primary action hierarchy, required feedback, loading copy, completion confirmation, and keyboard focus in `frontend/e2e/survey.spec.ts`.

### Implementation for User Story 2

- [X] T011 [US2] Redesign the active survey structure with editorial page context, progress caption, page heading, clear primary action, and preserved submit/locking logic in `frontend/src/pages/survey/SurveyPage.tsx`.
- [X] T012 [P] [US2] Improve question field semantics and presentation hooks so prompts, required indicators, selects, inputs, and long labels remain readable and associated in `frontend/src/components/survey/QuestionField.tsx`.
- [X] T013 [P] [US2] Present completion and success feedback using the shared invitation identity and restrained status treatment in `frontend/src/components/survey/SurveyStatus.tsx`.
- [X] T014 [US2] Add survey-specific spacing, field, progress, validation, loading, completion, and responsive rules in `frontend/src/styles.css` without weakening the global focus or contrast treatment.

**Checkpoint**: US2 is independently testable through the existing survey submission flow and preserves all API interactions.

---

## Phase 5: User Story 3 - Experience a Consistent Private-Event Identity (Priority: P2)

**Goal**: Apply the same serious visual language to viewport-unavailable, loading, error, and completion states so no guest-facing state feels like a separate application.

**Independent Test**: Review normal, loading, error, completed, and desktop viewport-unavailable states and verify shared palette, typography, spacing, decorative restraint, and clear focus.

### Implementation for User Story 3

- [X] T015 [P] [US3] Redesign the viewport-unavailable message as a calm editorial state while preserving the existing mobile-only rule in `frontend/src/components/MobileOnlyGuard.tsx`.
- [X] T016 [US3] Add explicit shared state selectors and restrained styling for unavailable, loading, error, completed, and secondary-action states in `frontend/src/styles.css`.
- [X] T017 [US3] Verify the administrator toggle remains understandable and visually subordinate while preserving its existing role behavior in `frontend/src/App.tsx`.

**Checkpoint**: All defined guest-facing states use the same private-event identity and remain independently understandable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete redesign against the specification, contract, and project quality gates.

- [X] T018 [P] Review all changed guest-facing components against the UI contract in `specs/002-luxury-guest-experience/contracts/ui.md` and correct any duplicated or conflicting presentation rules in `frontend/src/styles.css`.
- [X] T019 [P] Exercise long event, guest, and question copy plus narrow viewport and keyboard-only scenarios using the manual walkthrough in `specs/002-luxury-guest-experience/quickstart.md`.
- [X] T020 Run `npm run typecheck`, `npm run test`, `npm run build`, and `npm run e2e` from `frontend/` and resolve any regressions in the changed frontend files.
- [X] T021 Confirm the final implementation satisfies FR-001 through FR-012 and SC-001 through SC-006 by recording any remaining validation limitations in `specs/002-luxury-guest-experience/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T001 and T002 can run in parallel.
- **Foundational (Phase 2)**: Depends on T001 and T002; T003 must complete before component styling work.
- **User Story 1 (Phase 3)**: Depends on T003, T004, and T005.
- **User Story 2 (Phase 4)**: Depends on T003, T004, and T005; it can proceed independently from US1 after the foundation.
- **User Story 3 (Phase 5)**: Depends on T003, T004, and T005; it should follow the shared state conventions established by US1 and US2.
- **Polish (Phase 6)**: Depends on all selected user story tasks.

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on another user story after the foundational phase; recommended MVP.
- **User Story 2 (P1)**: No dependency on US1 after the foundational phase; uses the same shared visual primitives.
- **User Story 3 (P2)**: Depends conceptually on the state selectors and styling patterns introduced by US1 and US2, but does not change their functional behavior.

### Parallel Opportunities

- T001 and T002 can run in parallel.
- After T003, T007 and T008 can run in parallel because they modify different page files; T009 follows both because it modifies shared CSS.
- T012 and T013 can run in parallel because they modify different survey component files; T011 and T014 must be coordinated with their shared page/CSS dependencies.
- T015 and T017 can run in parallel because they modify different component files; T016 follows the state markup decisions.
- T018 and T019 can run in parallel before the final command suite in T020.

## Parallel Example: User Story 1

```text
Task T007: Redesign sign-in markup in frontend/src/pages/auth/LoginPage.tsx
Task T008: Redesign registration markup in frontend/src/pages/auth/RegisterPage.tsx
```

## Parallel Example: User Story 2

```text
Task T012: Improve question field semantics in frontend/src/components/survey/QuestionField.tsx
Task T013: Present completion feedback in frontend/src/components/survey/SurveyStatus.tsx
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup and Foundational phases.
2. Complete US1 authentication presentation and its focused E2E assertions.
3. Run US1 independent validation at narrow and desktop viewports.
4. Stop for a demo if the invitation entry experience is the immediate release goal.

### Incremental Delivery

1. Add US1 to establish the private invitation entry point.
2. Add US2 to redesign the core participant task without changing the API flow.
3. Add US3 to normalize unavailable and status states.
4. Run the full quickstart validation and record any limitations.

## Notes

- Every task uses the required `- [ ] [TaskID] [P?] [Story?]` checklist format and names the file or documentation path it affects.
- No new backend, API, persistence, font, or styling-framework work is included.
- Existing dirty files outside the listed frontend and feature-document paths must not be reverted as part of implementation.

---

## Phase 7: Convergence

- [X] T022 Make the shared header reflow safely at the minimum supported narrow viewport and verify there is no horizontal scrolling per FR-007 and US1/AC3 (partial).
- [X] T023 Replace the brass caption text treatment with a sufficiently contrasting text color while retaining brass for non-text accents per FR-009 (partial).

---

description: "Task list for desktop administrator login"
---

# Tasks: Desktop Administrator Login

**Input**: Design documents from `/specs/005-admin-desktop-login/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/ui.md, quickstart.md

**Tests**: Included because the constitution requires automated coverage for new
behavior and the plan identifies browser-boundary regressions.

**Organization**: Tasks are grouped by user story so each story can be
implemented and tested independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing frontend test and browser-entry surfaces used
by this focused change.

- [X] T001 [P] Confirm the frontend validation scripts in `frontend/package.json` and browser configuration in `frontend/playwright.config.ts` support desktop and mobile viewport scenarios
- [X] T002 [P] Confirm existing administrator and participant account fixtures/helpers in `frontend/e2e/admin.spec.ts` and `frontend/e2e/auth.spec.ts` can support the planned login and device-boundary scenarios

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Preserve the existing authorization and device-boundary contracts
before changing the unauthenticated route branch.

**Checkpoint**: Existing role-based authorization and participant guard
behavior are identified and protected by the story tests.

- [X] T003 Confirm the existing role/session authorization boundary in `frontend/src/App.tsx` and `backend/app/api/dependencies.py`; record that `/panel` is an entry path and not an authorization grant

---

## Phase 3: User Story 1 - Sign In as Administrator on Desktop (Priority: P1) 🎯 MVP

**Goal**: Allow valid and invalid administrator authentication through `/panel`
from a desktop browser without a mobile-device block.

**Independent Test**: Open `/panel` in a desktop Playwright context, verify the
login form is visible, authenticate with administrator credentials, verify the
administration panel opens, then submit invalid credentials and verify the
existing error state remains retryable.

### Tests for User Story 1

- [X] T004 [P] [US1] Add Playwright coverage for desktop `/panel` login visibility, successful administrator sign-in, and administration-panel access in `frontend/e2e/admin.spec.ts`
- [X] T005 [US1] Add Playwright coverage for invalid administrator credentials on desktop `/panel`, asserting the existing actionable error and usable retry form in `frontend/e2e/admin.spec.ts`

### Implementation for User Story 1

- [X] T006 [US1] Update the unauthenticated render branch in `frontend/src/App.tsx` so `/panel` renders the existing login/register flow without `MobileOnlyGuard`, while non-`/panel` participant entry remains guarded
- [X] T007 [US1] Preserve role-based post-login routing in `frontend/src/App.tsx` so only an authenticated `administrator` renders `AdminPanelPage`, while participant sessions retain the existing guarded survey path

**Checkpoint**: Desktop administrators can sign in through `/panel`; invalid
credentials remain recoverable; no route or viewport grants administrator
permissions.

---

## Phase 4: User Story 2 - Preserve Participant Device Boundaries (Priority: P2)

**Goal**: Ensure the targeted `/panel` exception does not expose the participant
survey on unsupported desktop viewports.

**Independent Test**: Verify the ordinary participant entry path remains blocked
on desktop, an authenticated participant remains blocked from survey controls on
desktop, and the same participant can use the survey on a supported mobile
viewport.

### Tests for User Story 2

- [X] T008 [P] [US2] Add Playwright regression coverage for unauthenticated participant desktop guidance and authenticated participant desktop survey blocking in `frontend/e2e/auth.spec.ts`
- [X] T009 [US2] Add Playwright regression coverage for authenticated participant survey access on a supported mobile viewport in `frontend/e2e/auth.spec.ts`
- [X] T010 [US2] Add focused route/role rendering assertions for the participant-versus-administrator boundary in `frontend/tests/unit/authPages.test.tsx`

### Implementation for User Story 2

- [X] T011 [US2] Verify and, only if required by the new route branch, adjust `frontend/src/components/MobileOnlyGuard.tsx` so its desktop threshold and guidance remain unchanged for participant flows

**Checkpoint**: Participant desktop restrictions and mobile survey access remain
unchanged while the administrator desktop login path works.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Complete verification and ensure the documented contract remains
consistent with the implementation.

- [X] T012 [P] Run the focused frontend unit and browser tests covering `frontend/e2e/admin.spec.ts`, `frontend/e2e/auth.spec.ts`, and `frontend/tests/unit/authPages.test.tsx`
- [X] T013 [P] Run frontend type validation and production build with `frontend/package.json` scripts
- [X] T014 Run the scenarios in `specs/005-admin-desktop-login/quickstart.md` and record any unavoidable environment limitation
- [X] T015 Review the final change against `specs/005-admin-desktop-login/contracts/ui.md` and `.specify/memory/constitution.md`, ensuring no backend or authorization contract was broadened

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; T001 and T002 can run in parallel.
- **Foundational (Phase 2)**: T003 depends on completion of Phase 1 and blocks
  story implementation.
- **User Story 1 (Phase 3)**: T004 and T005 can be written in parallel after
  T003; T006 and T007 depend on the test expectations and modify the shared
  application boundary.
- **User Story 2 (Phase 4)**: Depends on the shared route decision from T006
  and T007; T008-T010 can run in parallel after those changes, while T011 is
  only needed if regression testing identifies a guard integration issue.
- **Polish (Phase 5)**: Depends on the desired user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Depends only on the foundational authorization review;
  it is the MVP.
- **User Story 2 (P2)**: Depends on User Story 1's shared route-aware render
  change, then is independently testable through participant scenarios.

### Parallel Opportunities

- T001 and T002 can run in parallel.
- T004 and T005 can run in parallel because they add separate scenarios to the
  same test area but must be merged carefully if performed by multiple people.
- T008, T009, and T010 can run in parallel after the shared implementation.
- T012 and T013 can run in parallel once implementation is complete.

## Parallel Example: User Story 1

```text
Task: Add desktop /panel success coverage in frontend/e2e/admin.spec.ts
Task: Add desktop /panel invalid-credentials coverage in frontend/e2e/admin.spec.ts
```

## Parallel Example: User Story 2

```text
Task: Add participant desktop guidance coverage in frontend/e2e/auth.spec.ts
Task: Add participant mobile survey coverage in frontend/e2e/auth.spec.ts
Task: Add route/role assertions in frontend/tests/unit/authPages.test.tsx
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 setup and Phase 2 authorization review.
2. Add the failing desktop `/panel` administrator scenarios.
3. Implement the route-aware unauthenticated branch in `frontend/src/App.tsx`.
4. Verify successful and failed desktop administrator authentication.
5. Stop for MVP validation before extending regression coverage.

### Incremental Delivery

1. Deliver User Story 1 as the desktop administrator login MVP.
2. Add User Story 2 regression coverage for participant desktop/mobile behavior.
3. Run cross-cutting validation and contract review.

### Notes

- `[P]` tasks touch independent files or test concerns and can be parallelized
  when the listed dependencies are satisfied.
- Every task includes an explicit repository path.
- No new database entity, API endpoint, migration, or backend role rule is
  required by the approved design.

---

## Phase 6: Convergence

- [X] T016 Add a Playwright regression in `frontend/e2e/admin.spec.ts` that opens the authenticated administrator panel on a desktop viewport and verifies document width does not exceed the viewport while panel navigation and primary actions remain reachable per FR-008 and SC-005 (partial)

---

## Phase 7: Convergence

- [X] T017 Add a Playwright regression in `frontend/e2e/admin.spec.ts` that opens unauthenticated `/panel` on a desktop viewport and verifies the sign-in form is visible without horizontal overflow per FR-008 and SC-005 (partial)

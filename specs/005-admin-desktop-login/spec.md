# Feature Specification: Desktop Administrator Login

**Feature Branch**: `005-admin-desktop-login`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "Logging into an admin account does not require a mobile device"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign In as Administrator on Desktop (Priority: P1)

As an administrator, I want to sign in from a desktop browser without needing a
mobile device, so that I can operate the administration panel from a PC.

**Why this priority**: Desktop access is required for the administrator's
primary workflow and must not be blocked by participant-oriented device rules.

**Independent Test**: Open the administrator entry point in a desktop browser,
sign in with valid administrator credentials, and verify that the
administration workspace is reachable without a mobile-device prompt.

**Acceptance Scenarios**:

1. **Given** a desktop browser and an administrator entry point, **When** the
   administrator opens the sign-in screen, **Then** the sign-in form is
   available without requiring mobile-device detection or a mobile viewport.
2. **Given** valid administrator credentials submitted from a desktop browser,
   **When** authentication succeeds, **Then** the administrator can open the
   administration panel and its controls.
3. **Given** invalid administrator credentials submitted from a desktop browser,
   **When** authentication fails, **Then** a clear authentication error is shown
   and the sign-in form remains usable.

---

### User Story 2 - Preserve Participant Device Boundaries (Priority: P2)

As an event owner, I want participant device restrictions to remain unchanged,
so that removing the administrator restriction does not unintentionally make
the participant experience desktop-accessible.

**Why this priority**: Administrator desktop access is a targeted exception and
must not weaken the existing participant-facing experience.

**Independent Test**: Open the application as a participant on a desktop
browser and verify the participant-facing mobile restriction remains visible,
then verify the same participant can continue from a supported mobile viewport.

**Acceptance Scenarios**:

1. **Given** an unauthenticated desktop visitor entering the administrator
   entry point, **When** the visitor has not yet authenticated, **Then** the
   sign-in flow remains available so an administrator can log in.
2. **Given** an authenticated participant using an unsupported desktop
   viewport, **When** the participant opens the survey, **Then** the existing
   mobile-device guidance remains visible and survey controls are not exposed.
3. **Given** an authenticated participant using a supported mobile viewport,
   **When** the participant opens the survey, **Then** the participant can use
   the existing survey flow normally.

### Edge Cases

- An administrator signs in from a narrow desktop window that is still wider
  than the participant mobile threshold.
- A desktop administrator submits invalid credentials repeatedly and must receive
  the existing safe error treatment without a device-related message.
- A participant and administrator use the same browser at different times; role
  changes must not leave the wrong device restriction visible.
- An administrator opens `/panel` before authentication and is redirected to a
  usable desktop sign-in flow.
- A non-administrator must not gain administrator controls merely because the
  sign-in flow is desktop-accessible.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The administrator sign-in flow MUST be usable from a desktop
  browser without requiring a mobile device or mobile viewport.
- **FR-002**: A successfully authenticated administrator MUST be able to reach
  the administration panel from a desktop browser.
- **FR-003**: Administrator authentication errors MUST remain clear, actionable,
  and usable on desktop without exposing credentials or role-sensitive details.
- **FR-004**: Making administrator sign-in desktop-accessible MUST NOT expose
  administrator controls to unauthenticated users or non-administrator accounts.
- **FR-005**: The existing participant mobile-device restriction MUST remain
  active for authenticated participants using unsupported desktop viewports.
- **FR-006**: Participants using a supported mobile viewport MUST retain access
  to the existing survey flow.
- **FR-007**: Opening the administrator entry point before authentication MUST
  present a desktop-usable authentication path rather than a mobile-only block.
- **FR-008**: The desktop administrator sign-in and panel experience MUST remain
  usable without clipped forms, inaccessible actions, or horizontal overflow.

### Key Entities

- **Administrator Session**: An authenticated administrator identity with access
  to the administration workspace.
- **Device Access Context**: The browser and viewport context used to decide
  whether participant-facing restrictions apply.
- **Role Access Boundary**: The distinction between administrator controls and
  participant survey access after authentication.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of tested desktop-browser scenarios, valid administrator
  credentials reach the administration panel without a mobile-device prompt.
- **SC-002**: In 100% of tested invalid-credential scenarios, administrators
  receive a clear error and can retry from the same desktop form.
- **SC-003**: In 100% of authorization scenarios, unauthenticated users and
  participants cannot access administrator controls.
- **SC-004**: In 100% of regression scenarios, participants on unsupported
  desktop viewports remain blocked by the existing mobile guidance.
- **SC-005**: At least 95% of tested desktop administrator viewports keep the
  sign-in form, panel navigation, and primary actions reachable without
  horizontal scrolling.
- **SC-006**: At least 95% of first-time administrators can identify the
  desktop sign-in path and reach the panel within 30 seconds.

## Assumptions

- The existing session-based authentication and administrator role model will
  be reused.
- The administrator entry point is the existing `/panel` route and its
  authentication fallback.
- Participant mobile restrictions remain in scope and are not redesigned.
- Desktop administrator access applies to authenticated administrator workflows;
  it does not grant administrator permissions to other roles.
- Existing authentication rate limiting, CSRF protections, and safe error
  messaging remain unchanged.

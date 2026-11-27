# Feature Specification: Admin Registration Toggle

**Feature Branch**: `007-registration-toggle`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "The admin can enable or disable registration via the panel."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin switches registration on or off (Priority: P1)

An administrator opens the admin panel and finds a clearly labelled setting that shows whether new participant registration is currently enabled. They can change it with one action and see the new state confirmed.

**Why this priority**: This is the core request; without it the admin has no control over who can join.

**Independent Test**: Sign in as admin, switch the setting off, confirm the panel shows "disabled"; reload and confirm the state persists; switch it back on.

**Acceptance Scenarios**:

1. **Given** registration is enabled, **When** the admin disables it, **Then** the panel shows registration as disabled and the state persists after reload and re-login.
2. **Given** registration is disabled, **When** the admin enables it, **Then** the panel shows registration as enabled.
3. **Given** a non-admin user or unauthenticated visitor, **When** they try to change the setting, **Then** the change is refused and the state is unchanged.

---

### User Story 2 - Visitors are blocked from registering while disabled (Priority: P1)

When registration is disabled, a visitor cannot create a new account and is told clearly that registration is currently closed. When enabled, registration works as before.

**Why this priority**: The setting is meaningless unless it actually prevents new sign-ups.

**Independent Test**: With registration disabled, open the registration page and attempt to register; verify no account is created and a closed message is shown. Enable it and verify registration succeeds.

**Acceptance Scenarios**:

1. **Given** registration is disabled, **When** a visitor opens the registration page, **Then** they see a message that registration is closed and cannot submit a registration.
2. **Given** registration is disabled, **When** a registration request is submitted by any means, **Then** it is rejected and no account is created.
3. **Given** registration is enabled, **When** a visitor submits valid details, **Then** the account is created as before.
4. **Given** registration is disabled, **When** an existing participant signs in, **Then** sign-in and survey participation work normally.

---

### Edge Cases

- A visitor loads the registration form while enabled, the admin disables registration, then the visitor submits: the submission is rejected with the closed message.
- The admin toggles the setting repeatedly or from two sessions: the last change wins and the panel shows the current state.
- The existing login page's registration link is hidden or replaced by the closed notice while disabled.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The admin panel MUST display the current registration state (enabled or disabled).
- **FR-002**: Administrators MUST be able to enable and disable registration from the panel with a single action.
- **FR-003**: The setting MUST persist until an administrator changes it again.
- **FR-004**: While disabled, the system MUST reject every new registration attempt and create no account.
- **FR-005**: While disabled, the registration page MUST show a clear, user-friendly message that registration is closed.
- **FR-006**: Disabling registration MUST NOT affect sign-in, sessions, or survey progress of existing participants.
- **FR-007**: Only authenticated administrators MUST be able to change the setting.
- **FR-008**: Registration MUST be enabled by default on first deployment, preserving current behavior.
- **FR-009**: When enabling registration, the administrator MAY specify a duration (e.g., 2 hours); once it elapses, registration MUST close automatically without admin action. Without a duration, registration stays open until disabled.
- **FR-010**: The panel MUST show when an open window ends.
- **FR-011**: While registration is closed (manually or by expiry), users MUST see exactly: "We don't want you here. Get out of here."

### Key Entities

- **Registration Setting**: A single application-wide on/off state controlling whether new participants may register.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An admin can change the registration state in under 10 seconds from the panel.
- **SC-002**: 100% of registration attempts made while disabled are rejected and create no accounts.
- **SC-003**: A change of state takes effect for visitors immediately, with the next page view or submission.
- **SC-004**: 100% of existing participants can still sign in and continue surveys while registration is disabled.

## Assumptions

- There is one global setting; per-survey registration or future-scheduled windows are out of scope (only a duration from the moment of enabling).
- Registration is enabled by default.
- The admin panel and admin authentication already exist and are reused.
- Disabling registration does not remove or deactivate existing accounts.
- Admin actions for this setting do not require a separate audit log.

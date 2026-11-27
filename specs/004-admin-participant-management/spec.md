# Feature Specification: Admin Participant Management

**Feature Branch**: `004-admin-participant-management`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "On the main page of the admin panel, there must be a view listing the participants and the questions they have answered. The admin has the ability to remove participant"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Review Participant Progress (Priority: P1)

As an administrator, I want to see a list of participants and the questions each
participant has answered, so that I can monitor response progress from the main
administration workspace.

**Why this priority**: Participant progress is the primary operational view
needed to manage an active event.

**Independent Test**: Sign in as an administrator, open the main administration
page, and verify that participant rows show their identity and answered-question
progress for a controlled set of responses.

**Acceptance Scenarios**:

1. **Given** participants and questions exist, **When** an administrator opens the
   main administration page, **Then** a participant view is visible without
   requiring a separate reporting workflow.
2. **Given** a participant has answered some questions, **When** the administrator
   views that participant, **Then** the participant row identifies the answered
   questions and distinguishes unanswered questions.
3. **Given** a participant has answered every available question, **When** the
   administrator views that participant, **Then** the row shows complete progress.
4. **Given** no participants exist, **When** the administrator opens the view,
   **Then** a clear empty state explains that no participants are currently
   available.

---

### User Story 2 - Remove a Participant (Priority: P1)

As an administrator, I want to remove a participant from the event, so that an
invited person who should no longer have access cannot continue participating.

**Why this priority**: Removing an ineligible or withdrawn participant is a
core administrative control and must be safe and explicit.

**Independent Test**: Sign in as an administrator, select a participant, confirm
removal, and verify that the participant can no longer access the participant
experience or appear in the active participant list.

**Acceptance Scenarios**:

1. **Given** an active participant is listed, **When** the administrator chooses
   remove, **Then** the interface asks for explicit confirmation before changing
   the participant's status.
2. **Given** removal is confirmed, **When** the operation succeeds, **Then** the
   participant is removed from the active list, their access is revoked, and the
   administrator receives a plain-language success message.
3. **Given** the administrator cancels removal, **When** the confirmation closes,
   **Then** the participant remains active and no data changes.
4. **Given** removal cannot be completed, **When** the operation fails, **Then**
   the participant remains visible with an actionable error and can be retried.

---

### User Story 3 - Preserve Administrative Boundaries (Priority: P1)

As a system owner, I want participant management to follow the existing
administrator access rules, so that participant information and removal controls
are not exposed to unauthorized users.

**Why this priority**: Participant identity and response progress are sensitive
administrative information.

**Independent Test**: Attempt to view the participant management data and remove
a participant as a non-administrator, then verify both actions are denied.

**Acceptance Scenarios**:

1. **Given** a non-administrator opens the application, **When** they attempt to
   access participant management, **Then** the participant list and removal
   controls are unavailable.
2. **Given** a non-administrator submits a participant-removal request, **When**
   the system receives it, **Then** the request is denied and the participant
   remains unchanged.
3. **Given** an administrator removes a participant, **When** the participant
   later attempts to continue, **Then** access is denied and no new responses
   can be submitted.

### Edge Cases

- A participant has no answered questions and must still appear in the list.
- A participant has answered questions on some pages but not others.
- A question is changed after a participant answered an earlier revision; the
  progress view must continue identifying the answered question correctly.
- The participant list contains enough rows to require scrolling or pagination
  without hiding removal controls.
- Two administrators attempt to remove the same participant; the result must be
  safe and communicate that the participant is already inactive.
- A participant removal is requested while a response submission is in progress;
  the system must not silently report a successful submission after access is
  revoked.
- Participant identifiers and response progress must not be shown outside
  administrator-authorized views.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The main administrator panel MUST provide a participant management
  view alongside the existing administrative workspace.
- **FR-002**: The participant view MUST list each active participant with a stable
  display identifier and their response progress.
- **FR-003**: The participant view MUST identify which configured questions each
  participant has answered and which remain unanswered.
- **FR-004**: The participant view MUST show clear loading, empty, unavailable,
  and error states without presenting stale data as current.
- **FR-005**: An administrator MUST be able to request removal of an active
  participant from the participant view.
- **FR-006**: Participant removal MUST require explicit confirmation and MUST
  revoke the participant's ability to access or submit the event response.
- **FR-007**: After successful removal, the participant MUST no longer appear in
  the active participant list and the interface MUST communicate the result.
- **FR-008**: Cancelling removal or receiving a failed removal response MUST NOT
  change the participant's active status.
- **FR-009**: Participant management data and removal actions MUST be restricted
  to authenticated administrators and protected by the existing administrative
  request safeguards.
- **FR-010**: Participant removal MUST be safe to repeat and MUST communicate
  when the participant has already been removed.
- **FR-011**: Confirmed participant removal MUST permanently delete that
  participant's response snapshots and page submissions. Subsequent aggregate
  statistics MUST exclude the deleted responses, while the removed participant
  MUST not remain available for active event access.
- **FR-012**: The participant view MUST remain usable on the supported PC layout
  and narrower browser windows without clipping identity, progress, or removal
  controls.

### Key Entities

- **Participant**: An invited person with an identifier, active or removed
  status, and access to the event response experience.
- **Question Progress**: The relationship between a participant and configured
  questions, including answered and unanswered state and the relevant question
  revision.
- **Participant Removal**: An administrative status change that revokes active
  access and permanently deletes the participant's response records.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administrators can locate the participant management view and
  identify a participant's answered-question progress within 30 seconds in at
  least 95% of usability checks.
- **SC-002**: For a controlled dataset, 100% of displayed answered and unanswered
  question states match independently verified participant submissions.
- **SC-003**: 100% of confirmed participant removals prevent subsequent
  participant access and new submissions.
- **SC-004**: 100% of cancelled or failed removal attempts leave the participant
  active and visible.
- **SC-005**: 100% of tested non-administrator list and removal attempts are
  denied without changing participant data.
- **SC-006**: At least 95% of tested PC and narrower-window scenarios keep
  participant progress and removal controls reachable.
- **SC-007**: Deleted participant responses are absent from aggregate statistics
  for 100% of controlled participant-removal tests.

## Assumptions

- The existing session and administrator role model is reused.
- “Remove participant” means deactivate the participant's active access and
  physically erase that participant's response snapshots and page submissions.
- The participant list shows identifiers and question progress, not raw response
  values, unless a later feature explicitly expands that scope.
- The initial view covers the current event and configured questions only.
- A participant who is removed can be restored only through a separate future
  administrative workflow; restoration is out of scope for this feature.
- Existing response submission and statistics behavior remains unchanged except
  that removed participants cannot create new submissions.

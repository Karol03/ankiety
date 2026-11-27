# Feature Specification: Admin Python Script on Response

**Feature Branch**: `008-response-python-script`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "An admin can add a short Python script to a given response."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Attach a Script to a Response (Priority: P1)

As an administrator, I want to attach a short Python script to a specific
participant response, so that I can keep related code (e.g. a solution, snippet
or note) together with that response.

**Why this priority**: Attaching the script is the core of the feature; every
other story depends on it.

**Independent Test**: Sign in as an administrator, open a response with no
script, add a short Python script, save, and reopen the response to confirm the
script is shown.

**Acceptance Scenarios**:

1. **Given** an administrator is viewing a response without a script, **When**
   they enter a short Python script and save, **Then** the script is stored and
   displayed with that response.
2. **Given** a response already has a script, **When** the administrator views
   it, **Then** the script is shown with preserved line breaks and indentation.
3. **Given** a non-administrator (participant or guest), **When** they try to
   add a script to a response, **Then** the action is unavailable and denied.

---

### User Story 2 - Edit or Remove a Script (Priority: P2)

As an administrator, I want to change or remove a script I attached, so that I
can correct mistakes or withdraw it.

**Why this priority**: Needed to keep the attachment accurate, but secondary to
adding it.

**Independent Test**: On a response with a script, edit the text and save, then
remove it and confirm the response no longer shows a script.

**Acceptance Scenarios**:

1. **Given** a response has a script, **When** the administrator edits and saves
   it, **Then** the updated script replaces the previous one.
2. **Given** a response has a script, **When** the administrator removes it and
   confirms, **Then** the response shows no script.

---

### User Story 3 - See Which Responses Have Scripts (Priority: P3)

As an administrator, I want responses that carry a script to be visibly marked
in the responses view, so that I can find them quickly.

**Why this priority**: Convenience that improves discoverability only.

**Independent Test**: Attach a script to one of several responses and confirm
only that response shows the indicator.

**Acceptance Scenarios**:

1. **Given** several responses where one has a script, **When** the
   administrator views the list, **Then** only that response is marked.

### Edge Cases

- Empty or whitespace-only script: rejected with a clear message.
- Script exceeding the maximum length: rejected with a message stating the limit; the entered text is not lost.
- Script containing special characters, markup or very long lines: stored and shown as plain text without being interpreted.
- Response deleted (e.g. participant removed): its script is removed with it.
- Two administrators edit the same script: the last saved version wins.
- Administrator session expires before saving: the administrator must sign in again and nothing partial is saved.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Administrators MUST be able to add one short Python script to any given response.
- **FR-002**: The system MUST restrict adding, editing and removing scripts to authenticated administrators.
- **FR-003**: The system MUST limit script length to 5,000 characters and reject empty scripts with a clear message.
- **FR-004**: The system MUST persist the script with its response and display it with line breaks and indentation preserved.
- **FR-005**: Administrators MUST be able to edit and remove an attached script, with confirmation before removal.
- **FR-006**: The system MUST treat the script as plain text only; it MUST NOT be executed by the system.
- **FR-007**: The system MUST visibly mark responses that have a script in the administrator's responses view.
- **FR-008**: The system MUST delete a script when its response is deleted.
- **FR-009**: Scripts MUST NOT be visible to participants or guests.

### Key Entities

- **Response**: A participant's submitted answer; may have at most one attached script.
- **Script**: Short Python text attached to a response, with its content and last-modified time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An administrator can attach a script to a response in under 1 minute.
- **SC-002**: 100% of saved scripts are redisplayed identically to the original, including indentation.
- **SC-003**: 0 scripts are visible to non-administrators in testing.
- **SC-004**: An administrator can identify all responses with scripts at a glance, in under 10 seconds for a list of 100 responses.

## Assumptions

- "Response" means a participant's submitted answer, managed from the admin panel.
- "Add a script" means storing and displaying Python code with the response; the system does not run it.
- One script per response; "short" means up to 5,000 characters.
- Scripts are visible only to administrators.
- Existing administrator authentication is reused.
- Syntax highlighting and validation of Python syntax are out of scope.

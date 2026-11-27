# Feature Specification: Registration with Name, Username and Password

**Feature Branch**: `010-email-registration-login`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "During registration, the required fields are name, username, and password. Logging in is done using your username and password."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register with name, username and password (Priority: P1)

A new participant creates an account by providing their name, a username and a password. All three fields are required.

**Why this priority**: Without accounts, participants cannot access the survey.

**Independent Test**: Submit the registration form with valid name, username and password and confirm an account is created.

**Acceptance Scenarios**:

1. **Given** a visitor without an account, **When** they submit a valid unused name, a valid unused username and a sufficiently strong password, **Then** an account is created and they are told registration succeeded.
2. **Given** the registration form, **When** any of name, username or password is empty, **Then** registration is rejected and the missing field is indicated.
3. **Given** a username already registered, **When** a visitor registers with it, **Then** registration is rejected with "This username is already registered".
4. **Given** a name that is not letters only or is not a known first or last name (names-dataset), **When** submitted, **Then** registration is rejected with "Please enter a valid name".
5. **Given** a name already registered (case-insensitive), **When** submitted, **Then** registration is rejected with "This name already exists".
6. **Given** a weak password (zxcvbn score 0-1, taking name and username into account), **When** submitted, **Then** registration is rejected with "The provided password is already in use".

---

### User Story 2 - Log in with username and password (Priority: P1)

A registered participant logs in using their username and password.

**Why this priority**: Required to return to and use the account.

**Independent Test**: Register, then log in with the same username and password and confirm access is granted.

**Acceptance Scenarios**:

1. **Given** a registered participant, **When** they submit the correct username and password, **Then** they are logged in.
2. **Given** a login attempt, **When** the username is unknown or the password is wrong, **Then** login is rejected with a single generic "invalid credentials" message.
3. **Given** the login form, **When** username or password is empty, **Then** login is rejected and the missing field is indicated.

### Edge Cases

- Username differing only by letter case or surrounding spaces is treated as the same username.
- Name differing only by letter case or surrounding spaces is treated as the same name.
- Name consisting only of whitespace is treated as empty.
- Accounts created before this feature have no name and can still log in.
- Repeated form submission (double tap) creates only one account.
- Very long inputs are rejected with a clear message rather than failing silently.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Registration MUST require name, username and password; no other field is required.
- **FR-002**: System MUST reject registration when any required field is empty or whitespace-only, indicating which field is missing.
- **FR-003**: Name MUST consist of letters only (max 100 characters) and be a first or last name known to names-dataset.
- **FR-004**: System MUST enforce unique names and unique usernames, each compared case-insensitively and ignoring surrounding spaces.
- **FR-005**: Password MUST be 8-72 characters and reach a zxcvbn score of at least 2, evaluated with name and username as user inputs.
- **FR-006**: System MUST store passwords only in a non-recoverable (hashed) form and never display them.
- **FR-007**: Participants MUST be able to log in using only their username and password; name is not used for login.
- **FR-008**: Failed login MUST show the same generic message regardless of whether the username exists.

### Key Entities

- **Participant Account**: Name (unique, case-insensitive), username (unique login identifier), password (stored non-recoverably).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new participant can complete registration in under 1 minute.
- **SC-002**: A registered participant can log in in under 15 seconds.
- **SC-003**: 100% of registration attempts with a missing required field, invalid or duplicate name, duplicate username or weak password are rejected.
- **SC-004**: 100% of login attempts with wrong credentials are rejected without revealing whether the username exists.
- **SC-005**: 95% of users complete registration on the first attempt.

## Assumptions

- Password recovery remains out of scope, as in the original survey application.
- Users are logged in automatically or directed to login after registration, following existing application behaviour.
- Email collection and ownership verification are out of scope.
- Existing admin login behaviour is unchanged.

# Research: Admin Participant Management

## Decision: Reuse existing administrator authorization and CSRF boundaries

**Rationale**: The application already protects `/api/admin` routes with session,
role, and CSRF dependencies. Reusing these boundaries avoids a second permission
model and keeps participant data behind the existing administrator workflow.

**Alternatives considered**: A separate participant-management authentication
mechanism was rejected because it would duplicate security policy and increase
review surface.

## Decision: Use a profile-only response disclosure flow

**Rationale**: The list needs progress visibility without exposing response content
for every participant. The list returns answered-question identifiers and status;
the profile endpoint returns response values only after an administrator explicitly
selects a participant.

**Alternatives considered**: Including response values in the list was rejected
because it increases accidental disclosure and makes a dense desktop table harder
to scan.

## Decision: Delete participant response records transactionally

**Rationale**: The planning clarification requires removal to delete all responses.
SQLite foreign-key relationships and one immediate transaction can delete response
snapshots, page submissions, sessions, and the participant account/status
consistently. The operation must fail as a whole rather than leaving partial data.

**Alternatives considered**: Soft deletion with retained responses was rejected
because it conflicts with the explicit requirement that removal deletes responses.
An asynchronous deletion job was rejected because the current scope is one event
and immediate confirmation is preferable.

## Decision: Make removal idempotent and explicit

**Rationale**: Repeated administrator actions and concurrent tabs are expected.
Removing an already removed participant returns a clear inactive/not-found result
without deleting unrelated data.

**Alternatives considered**: Treating every repeat as a generic server error was
rejected because it gives administrators no actionable explanation.

## Decision: Recompute active participant progress from current records

**Rationale**: The list should not show stale progress after submissions or removal.
The service will derive answered-question state from active participant records and
current question revisions, preserving snapshot identity where needed.

**Alternatives considered**: Maintaining a separate denormalized progress table was
rejected for the initial scope because it introduces synchronization and deletion
complexity.

## Decision: Validate privacy and destructive behavior at multiple levels

**Rationale**: Unit tests cover deletion transaction behavior, integration tests
cover authorization and data contracts, and Playwright covers profile disclosure,
confirmation, cancellation, and post-removal UX.

**Alternatives considered**: Browser-only coverage was rejected because transaction
atomicity and response deletion need direct backend verification.

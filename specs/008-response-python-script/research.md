# Research: Admin Python Script on Response

No NEEDS CLARIFICATION items remained; decisions below fix the design choices.

## Decision 1: "Response" = a `response_snapshots` row
- **Decision**: A script attaches to one answer (one `response_snapshots.id`) shown in the admin participant profile.
- **Rationale**: It is the only persisted per-answer record; the profile view already lists them (spec 004).
- **Alternatives**: Attach to `page_submissions` (too coarse, several answers per page); new response table (duplicates data).

## Decision 2: Separate `response_scripts` table
- **Decision**: New table, `response_id` PRIMARY KEY, FK to `response_snapshots(id)` `ON DELETE CASCADE`, columns `content`, `updated_at`.
- **Rationale**: Keeps participant data untouched and enforces one script per response and FR-008 at the DB level.
- **Alternatives**: Nullable column on `response_snapshots` (mixes admin data into participant records, risks leaking via existing queries, FR-009).

## Decision 3: Schema delivery
- **Decision**: Append `CREATE TABLE IF NOT EXISTS` to `backend/migrations/001_initial.sql`, which `initialize_database()` re-runs on startup.
- **Rationale**: Existing mechanism, idempotent, no new migration runner (Principle V).

## Decision 4: Participant removal
- **Decision**: `participant_repository.remove` deletes scripts for the participant's snapshots explicitly before deleting snapshots (cascade as backstop).
- **Rationale**: Removal runs in one transaction; explicit delete is robust even if `foreign_keys` is off.

## Decision 5: API shape and security
- **Decision**: `PUT /admin/responses/{response_id}/script` (create/replace, idempotent, last write wins), `DELETE` same path. Reads are embedded in the existing profile response (`response_id`, `script`) and a `has_script` flag. All use `require_admin`; mutations use `require_csrf`.
- **Rationale**: Reuses auth/CSRF patterns; PUT gives last-saved-wins (spec edge case). Scripts never appear in participant/survey routes (FR-009).
- **Alternatives**: POST+PATCH (two paths for the same state).

## Decision 6: Validation
- **Decision**: Pydantic `content`: strip-check non-empty (whitespace-only rejected), max 5,000 chars; stored verbatim (no trimming, indentation kept). Errors 422 with message naming the limit.
- **Rationale**: FR-003/FR-004.

## Decision 7: Plain-text display, never executed
- **Decision**: Backend never imports/executes content. Frontend renders in `<pre><code>` via React text nodes (auto-escaped); no syntax highlighting.
- **Rationale**: FR-006; highlighting out of scope.

## Decision 8: Frontend
- **Decision**: Extend `ParticipantProfile` per response with a script panel (textarea, Save, Remove with confirm) and a "Script" badge; list-level marker via the profile list plus `script_count` on participant list items is NOT added; marker is shown in the profile (the responses view).
- **Rationale**: Responses are only visible in the profile view; list view intentionally hides response data (spec 004).

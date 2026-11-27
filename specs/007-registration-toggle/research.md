# Research: Admin Registration Toggle

## Auto-close mechanism
- **Decision**: Store `open_until` (UTC ISO timestamp); effective state computed on read: open iff `enabled = 1 AND (open_until IS NULL OR now < open_until)`.
- **Rationale**: No scheduler/background worker needed, survives restarts, immediate effect (SC-003), single source of truth.
- **Alternatives**: Background timer/cron job (extra moving part, drift on restart); client-side countdown (untrusted).

## Storage
- **Decision**: Single-row table `registration_settings` (`id` CHECK = 1), seeded open by default.
- **Rationale**: Matches existing SQLite usage; default preserves behavior (FR-008).
- **Alternatives**: Env var (needs redeploy); JSON file (no transactional safety).

## Duration input
- **Decision**: Admin supplies `duration_minutes` (integer 1–10080, i.e. up to 7 days) when enabling; omitted = open indefinitely. UI offers minutes/hours entry converted to minutes.
- **Rationale**: Simple, unambiguous, bounded.
- **Alternatives**: Absolute end datetime (timezone confusion).

## Closed message
- **Decision**: Constant `REGISTRATION_CLOSED_MESSAGE = "We don't want you here. Get out of here."` served by the backend; 403 `registration_closed` on register, and included in the status response so the UI doesn't duplicate text.
- **Alternatives**: Duplicate string in frontend (drift risk).

## Race handling
- **Decision**: Check state inside the same `BEGIN IMMEDIATE` transaction as the account insert.
- **Rationale**: A disable cannot interleave between check and insert (spec edge case).

## Visitor awareness
- **Decision**: Public `GET /auth/registration-status`, no auth/CSRF; frontend hides the register link / shows notice when closed; server still enforces.

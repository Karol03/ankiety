# Data Model

## Registration Setting (`registration_settings`)

| Field | Type | Rules |
|-------|------|-------|
| id | INTEGER PK | CHECK (id = 1); single row |
| enabled | INTEGER | 0/1; default 1 |
| open_until | TEXT NULL | UTC ISO-8601; only meaningful when enabled = 1; NULL = no expiry |
| updated_at | TEXT | UTC ISO-8601 |

Seeded with `INSERT OR IGNORE (1, 1, NULL, now)`.

## Derived state
`is_open = enabled = 1 AND (open_until IS NULL OR now < open_until)`

## Transitions
- Disable: `enabled = 0, open_until = NULL`.
- Enable without duration: `enabled = 1, open_until = NULL`.
- Enable with duration D minutes: `enabled = 1, open_until = now + D`.
- Expiry: no write; derived state flips to closed when `now >= open_until`. Re-enabling overwrites.

## Validation
- `duration_minutes`: integer 1–10080, only allowed when `enabled = true`.

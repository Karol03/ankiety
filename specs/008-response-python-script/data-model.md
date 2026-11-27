# Data Model: Admin Python Script on Response

## ResponseScript (new table `response_scripts`)

| Field | Type | Rules |
|-------|------|-------|
| `response_id` | TEXT PK | FK → `response_snapshots(id)` `ON DELETE CASCADE`; at most one script per response |
| `content` | TEXT NOT NULL | 1–5,000 chars, not whitespace-only; stored verbatim |
| `updated_at` | TEXT NOT NULL | ISO-8601 UTC, set on every save |

## Relationships
- Response (`response_snapshots`) 1 — 0..1 ResponseScript.
- Deleting a response (participant removal) deletes its script.

## State transitions
- none → present: `PUT` (create)
- present → present: `PUT` (replace; last save wins, `updated_at` refreshed)
- present → none: `DELETE`
- Deleting a nonexistent script: 404.

## Read model
Admin participant profile items gain `response_id` and `script` (`{content, updated_at}` or `null`). Participant/survey endpoints are unchanged and never expose scripts.

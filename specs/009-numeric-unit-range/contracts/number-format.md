# Contract: Number Response Format

Applies to admin question endpoints (`POST/PUT /admin/questions`, `GET /admin/questions`), participant survey page payloads, page submission, and statistics snapshots. All changes are additive.

## Format

```json
{ "kind": "number", "min": 0, "max": 60, "units": ["seconds", "minutes"], "unit": "seconds" }
```

All of `min`, `max`, `units`, `unit` are optional. Responses echo the normalised values.

Errors (HTTP 422 / validation message):
- `min > max` → "Number minimum must not exceed maximum"
- blank/duplicate/overlong unit, more than 10 units → "Number units must be unique, non-blank, at most 64 characters, max 10"

## Submission value (`responses[].value`)

| Format | Valid value |
|--------|-------------|
| no/one unit | `12.5` |
| ≥2 units | `{"value": 12.5, "unit": "minutes"}` |

Rejections (submission fails, nothing stored):
- non-numeric, bool, NaN/Infinity → "Response must be a number"
- out of range → "Response must be between {min} and {max} {unit}" (open bound omitted)
- unit not in `units`, or missing for multi-unit → "Response unit is not one of the configured units"

## Statistics

Multi-unit questions add `units` and `by_unit` (see [data-model](../data-model.md)); single/no-unit summaries are unchanged.

## UI contract (participant)

- Number input with unit shown as plain text beside it (no border, no distinct colour).
- Multi-unit: same text plus a chevron only; activating it opens the native picker. Accessible name: "{prompt} unit".
- Range error shown inline with the allowed range and selected unit; bounds inclusive.

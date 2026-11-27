# Data Model: Numeric Field Unit and Range

No schema migration. Data lives in existing JSON columns.

## Numeric Field (`survey_questions.response_format`, kind = `number`)

| Field | Type | Rules |
|-------|------|-------|
| `kind` | `"number"` | fixed |
| `unit` | string \| null | legacy single unit, trimmed, ≤64 chars, blank → null; normalised to `units[0]` when `units` set |
| `units` | string[] (optional) | ≤10 items, each trimmed, non-blank, ≤64 chars, unique case-insensitively; order = dropdown order, first = default |
| `min` | number \| null | finite, may be negative/decimal |
| `max` | number \| null | finite; must be `>= min` when both set (equal allowed) |

Validation: `min > max` → "Number minimum must not exceed maximum". Missing fields = unrestricted (existing questions unchanged).

## Numeric Answer (`response_snapshots.response_value`)

- No/one unit: plain JSON number (unchanged).
- Two or more units: `{"value": number, "unit": string}`; `unit` ∈ `units`.
- Rules: `value` finite, not bool; `min <= value <= max` (inclusive, each bound optional).
- Stored answers are never rewritten when format changes (FR-009).

## Statistics summary (derived)

- Single/no unit: `unit`, `numeric{count,minimum,maximum,average}` (unchanged).
- Multi-unit: `units`, `by_unit{<unit>: {count,minimum,maximum,average}}`.

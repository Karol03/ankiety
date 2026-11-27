# Data Model: Text-File List Import

## Existing Survey Question

Represents an administrator-configured survey question.

| Field | Type | Rules |
|---|---|---|
| `id` | identifier | Existing question identity |
| `response_format.kind` | literal | Must be `list-choose` for this feature |
| `response_format.options` | ordered list of strings | 1–10,000 trimmed, non-blank, case-insensitively unique options; each option is at most 256 characters |
| `revision` | integer | Existing revision increments only after a successful save |

## Text-File Import Draft

Transient editor state derived from one selected text file. It is not persisted as a
file or separate entity.

| Field | Type | Rules |
|---|---|---|
| `filename` | string | Used for display and extension validation |
| `raw_text` | text | Read from the selected file |
| `options` | ordered list of strings | Lines after BOM removal, line-ending normalization, trimming, blank-line removal, and validation |
| `status` | enum | `idle`, `valid`, or `invalid` |
| `error` | localized message or empty | Identifies the correction for invalid imports |

## State Transitions

1. `idle` → `valid` when a `.txt` file is readable and produces a valid ordered
   option list.
2. `idle` → `invalid` when extension, decoding, emptiness, duplicate, length, or
   count validation fails.
3. `valid` → saved question configuration only after the administrator submits the
   existing editor form successfully.
4. `invalid` or cancelled selection leaves the prior draft options unchanged.
5. Updating the saved option list increments the existing question revision; submitted
   responses are retained.

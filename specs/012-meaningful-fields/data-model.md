# Data Model: Meaningful Survey Fields

## Survey Question

Existing persisted question entity extended/validated with:

| Field | Type | Rules |
|---|---|---|
| `id` | string | Stable question identifier |
| `prompt` | string | Authored text; never translated by validation |
| `required` | boolean | Required questions reject missing/meaningless answers |
| `revision` | integer | Captured with submitted responses |
| `response_format` | discriminated object | One of the five supported formats below |

## Response Format

The `kind` discriminator selects exactly one configuration:

| Kind | Configuration | Validation |
|---|---|---|
| `text` | `max_length` | Integer from 1 through 10,000; required whitespace-only answers are invalid |
| `number` | `min`, `max`, `unit`, `units` | Finite inclusive bounds; `min <= max`; units are trimmed, nonblank, case-insensitively unique, max 64 characters each, max 10 |
| `choice` | `options` | At least one nonblank configured option; submitted value must match an option |
| `list-choose` | `options` | At least one nonblank, case-insensitively unique option; submitted value must match an option; participant list is searchable |
| `scale` | `min`, `max`, `min_label`, `max_label` | Integer inclusive endpoints with `min < max`; endpoint labels optional and bounded |

## Submitted Response

| Field | Type | Rules |
|---|---|---|
| `question_id` | string | Must identify a question on the submitted page |
| `question_revision` | integer | Must match the page's current question revision |
| `value` | typed value | Must satisfy the selected response format without silent coercion |
| `unit` | string or null | Required in the value object when multiple numeric units exist; must be configured |
| `submitted_at` | timestamp | Server-generated |

Numeric values with multiple units use `{ "value": number, "unit": string }`; otherwise
the existing scalar representation remains valid.

## Page Submission

| Field | Type | Rules |
|---|---|---|
| `page_revision` | integer | Must match the current page revision |
| `idempotency_key` | string | 8–128 characters; same key and payload replay returns the prior result |
| `responses` | list | Must contain valid answers for the page's required questions |

An invalid response makes the page submission unsuccessful; no partial success is
reported as a completed submission.

## Polish First-Name Source

| Field | Type | Rules |
|---|---|---|
| `source` | repository URL | `https://github.com/denmats/imiona_polskie` |
| `source_column` | string | `imie` |
| `normalized_name` | string | Trimmed Unicode case-folded first name |
| `runtime_index` | UTF-8 text file | One unique normalized entry per line; loaded locally |

The registration `Imie` validation compares the relevant input according to the
requested exclusion rule, case-insensitively, and returns the existing `invalid_name`
contract when rejected. The generated index is data, not authored survey content.

## Authentication Failure

Failed login responses retain:

```json
{
  "code": "<stable response error code>",
  "message": "Nie możemy potwierdzić twojej tożsamości (<stable response error code>).",
  "field_errors": {}
}
```

The status remains `401`; successful login and session behavior are unchanged.

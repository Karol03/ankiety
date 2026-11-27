# Data Model: Admin Statistics Panel

## Response formats

`survey_questions.response_format` remains JSON and gains explicit fields:

- `text`: `{ "kind": "text", "max_length": integer }`
- `number`: `{ "kind": "number", "unit": string | null }`
- `scale`: `{ "kind": "scale", "min": integer, "max": integer, "min_label": string | null, "max_label": string | null }`
- `choice`: existing `{ "kind": "choice", "options": string[] }`

Validation rules:

- Text limits are positive and bounded by the application maximum.
- Numeric units are trimmed and bounded in length.
- Scale minimum is less than scale maximum; endpoint labels are optional and bounded.
- Response values must conform to the configured format at submission time.
- Existing stored formats remain readable and unchanged.

## Statistics configuration

`statistics_configurations`

- `id` — UUID primary key
- `event_key` — current-event identifier, unique for the initial scope
- `selected_question_ids` — JSON array of question IDs
- `compilation_rules` — JSON object describing enabled summary types and privacy thresholds
- `created_at`, `updated_at` — ISO timestamps
- `revision` — optimistic configuration revision

The selected questions must exist and remain active. Invalid updates leave the prior
configuration intact.

## Statistics snapshot

`statistics_snapshots`

- `id` — UUID
- `configuration_id` — foreign key
- `dataset_as_of` — timestamp/boundary used for aggregation
- `extracted_at` — timestamp shown to administrators and in PDFs
- `invited_count`, `submission_count`, `completed_count`
- `incomplete_count`, `completion_rate`
- `state` — `ready`, `empty`, `unavailable`, or `failed`
- `headline_json` — trusted headline metrics and refresh context
- `question_summaries_json` — trusted per-question summaries

Question summaries contain question ID, revision, prompt snapshot, response kind,
response count, missing count, and type-specific values:

- choice/scale distributions include every configured option or scale value;
- numeric summaries include count, minimum, maximum, and average when valid values
  exist;
- text summaries include count and bounded, explicitly marked representative
  entries only when the configured privacy rule permits them.

## Presentation result

`presentation_jobs` records request state without storing PDF bytes:

- `id`, `snapshot_id`
- `state` — `queued`, `generating`, `ready`, `failed`
- `model`, `created_at`, `completed_at`
- `error_code` and `error_message` for actionable failure reporting

The initial implementation may process the job synchronously. The record provides
explicit state and future-safe traceability without exposing provider details to the
frontend.

## Relationships

- One event configuration selects many questions.
- One configuration produces many snapshots over time.
- One snapshot contains many question summaries.
- One presentation job references one snapshot.
- Response snapshots remain the source data; statistics tables are derived records.

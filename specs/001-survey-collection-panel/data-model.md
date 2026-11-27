# Data Model: Survey Collection Panel

## ParticipantAccount

Represents a person completing the survey.

| Field | Type | Rules |
|---|---|---|
| `id` | identifier | Primary key |
| `identifier` | text | Required, normalized, unique |
| `password_hash` | text | Required; never returned to clients |
| `role` | enum | `participant` or `administrator` |
| `created_at` | timestamp | Required |
| `disabled_at` | timestamp/null | Disabled accounts cannot authenticate |

## Session

Represents a revocable authenticated browser session.

| Field | Type | Rules |
|---|---|---|
| `id` | opaque token | Random, stored hashed where practical |
| `account_id` | identifier | References `ParticipantAccount` |
| `expires_at` | timestamp | Required; expired sessions are rejected |
| `created_at` | timestamp | Required |
| `revoked_at` | timestamp/null | Revoked sessions are rejected |
| `csrf_token` | opaque token | Required for state-changing requests |

## SurveyPage

Represents an ordered section shown to participants.

| Field | Type | Rules |
|---|---|---|
| `id` | identifier | Primary key |
| `position` | integer | Required, unique within the survey, positive |
| `title` | text | Required |
| `revision` | integer | Incremented when page configuration changes |
| `active` | boolean | Inactive pages are not presented |

## SurveyQuestion

Represents a prompt assigned to a page.

| Field | Type | Rules |
|---|---|---|
| `id` | identifier | Primary key |
| `page_id` | identifier | References `SurveyPage` |
| `position` | integer | Positive; determines display order on a page |
| `prompt` | text | Required and non-empty |
| `response_format` | enum/configuration | Required and validated |
| `required` | boolean | Determines submission validation |
| `active` | boolean | Inactive questions are omitted from new page views |
| `revision` | integer | Incremented when configuration changes |

## PageSubmission

Represents the irreversible submission of one page by one participant.

| Field | Type | Rules |
|---|---|---|
| `id` | identifier | Primary key |
| `participant_id` | identifier | References `ParticipantAccount` |
| `page_id` | identifier | References `SurveyPage` |
| `page_revision` | integer | Revision presented and validated at submission |
| `idempotency_key` | opaque text | Unique per participant and submission attempt |
| `submitted_at` | timestamp | Required |

**Invariants**:

- `UNIQUE(participant_id, page_id)` makes a page final at most once.
- A participant may submit only their earliest incomplete active page.
- `page_revision` must match the current page revision; otherwise return a conflict.
- The submission and all response snapshots commit atomically.

## ResponseSnapshot

Represents the answer captured permanently by a page submission.

| Field | Type | Rules |
|---|---|---|
| `id` | identifier | Primary key |
| `submission_id` | identifier | References `PageSubmission` |
| `question_id` | identifier | References `SurveyQuestion` |
| `question_revision` | integer | Revision answered |
| `prompt_snapshot` | text | Preserves historical wording |
| `response_value` | structured value | Validated against the captured format |

**Invariants**:

- Response snapshots are immutable after the enclosing page submission commits.
- Historical snapshots remain readable even when an administrator changes a question.
- Required questions must have a valid response before submission.

## State transitions

### Participant survey progress

`not_started -> in_progress -> submitted -> next_page`

- `not_started`: no page submission exists for the participant.
- `in_progress`: the earliest incomplete page is available for answering.
- `submitted`: the page submission and response snapshots are committed; the page is
  permanently read-only.
- `next_page`: the server resolves the next active page, or completion.

### Submission conflict handling

- Duplicate idempotency key with the same payload: return the original success.
- Duplicate idempotency key with different payload: return `409 Conflict`.
- Existing participant/page submission: return the original final state or `409`, but
  never create a second submission.
- Non-earliest page or stale page revision: return `409 Conflict`.
- SQLite lock timeout before commit: return an explicit retryable error; do not claim
  advancement.

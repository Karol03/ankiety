# Data Model: Admin Participant Management

## Participant

Represents an account currently or previously associated with the event.

| Field | Type | Rules |
|---|---|---|
| `id` | string | Stable internal identifier |
| `identifier` | string | Display identifier; administrator-only |
| `status` | enum | `active` or `removed` |
| `created_at` | timestamp | Required |
| `removed_at` | timestamp/null | Set when removal succeeds |
| `answered_count` | integer | Derived for active list |
| `question_count` | integer | Derived from configured/current questions |

## Question Progress

Derived relationship between an active participant and a configured question.

| Field | Type | Rules |
|---|---|---|
| `question_id` | string | Identifies the question |
| `question_revision` | integer | Identifies the answered revision |
| `prompt` | string | Question text visible to administrators |
| `answered` | boolean | True when a response snapshot exists |
| `submitted_at` | timestamp/null | Latest relevant submission time |

## Participant Profile Response

Returned only for an explicitly selected active participant profile.

| Field | Type | Rules |
|---|---|---|
| `question_id` | string | Configured question |
| `question_revision` | integer | Revision answered |
| `prompt` | string | Prompt snapshot |
| `response` | JSON value | Raw response visible only to administrators |
| `submitted_at` | timestamp | Required |

## Participant Removal

Destructive state transition:

```text
active
  -> removing (transaction-local only)
  -> removed
```

On success, the transaction:

1. Deletes the participant's response snapshots.
2. Deletes the participant's page submissions.
3. Revokes active sessions.
4. Marks the participant removed or otherwise excludes the account from active
   participant access and list queries.

The operation is atomic. On failure, response records, submissions, sessions,
and active status remain unchanged. A repeated removal returns an explicit
already-removed result.

## Relationships

- One participant has many page submissions.
- One page submission has many response snapshots.
- One question has many progress records across participants and revisions.
- Participant removal deletes the participant's submission and response records.

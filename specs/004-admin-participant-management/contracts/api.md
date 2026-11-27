# API Contract: Admin Participant Management

All endpoints require an authenticated administrator session. Mutating removal
requests require the existing CSRF protection. Errors use the repository's
structured error response conventions.

## List participants

`GET /api/admin/participants`

Response:

```json
{
  "participants": [
    {
      "id": "participant-id",
      "identifier": "guest@example.test",
      "status": "active",
      "answered_count": 2,
      "question_count": 3,
      "questions": [
        {"question_id": "q1", "prompt": "Attendance", "answered": true, "question_revision": 1},
        {"question_id": "q2", "prompt": "Dietary needs", "answered": false, "question_revision": 1}
      ]
    }
  ],
  "question_count": 3,
  "refreshed_at": "2026-11-27T14:00:00Z"
}
```

The list MUST NOT include raw response values.

## Get participant profile

`GET /api/admin/participants/{participant_id}`

Response:

```json
{
  "id": "participant-id",
  "identifier": "guest@example.test",
  "status": "active",
  "responses": [
    {
      "question_id": "q1",
      "question_revision": 1,
      "prompt": "Attendance",
      "response": "Yes",
      "submitted_at": "2026-11-27T13:00:00Z"
    }
  ]
}
```

The endpoint is only called after an explicit profile selection. Removed or
unknown participants return a structured not-available response without raw data.

## Remove participant

`DELETE /api/admin/participants/{participant_id}`

Successful response:

```json
{
  "id": "participant-id",
  "status": "removed",
  "deleted_response_count": 3
}
```

The operation is atomic and idempotent. A repeated request returns an explicit
already-removed error/result. Failed deletion returns an actionable error and
does not report success.

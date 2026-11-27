# API Contract: Survey Collection Panel

The backend exposes JSON endpoints under `/api`. The frontend consumes the generated
OpenAPI schema rather than maintaining independent request and response definitions.
All state-changing requests require an authenticated session where applicable and a
CSRF token.

## Common responses

### Error

```json
{
  "code": "string",
  "message": "user-facing explanation",
  "field_errors": {
    "field_name": "specific validation error"
  }
}
```

Status meanings:

- `400`: malformed request or unsupported transition
- `401`: missing, expired, or revoked session
- `403`: authenticated account lacks the required role or CSRF check failed
- `404`: resource does not exist or is not visible to the caller
- `409`: stale page revision, duplicate conflicting submission, or progression conflict
- `422`: request or response validation failed
- `503`: database unavailable or lock could not be acquired within the configured
  bounded timeout

## Authentication

### `POST /api/auth/register`

Creates a participant account.

Request:

```json
{
  "identifier": "participant@example.test",
  "password": "user-provided-password"
}
```

Response `201`:

```json
{
  "account": {
    "id": "account-id",
    "identifier": "participant@example.test",
    "role": "participant"
  }
}
```

Duplicate identifiers return `409`.

### `POST /api/auth/login`

Authenticates an account, rotates the session, and sets the session cookie.

Request:

```json
{
  "identifier": "participant@example.test",
  "password": "user-provided-password"
}
```

Response `200`:

```json
{
  "account": {
    "id": "account-id",
    "identifier": "participant@example.test",
    "role": "participant"
  },
  "next": {
    "kind": "survey_page",
    "page_id": "page-id"
  }
}
```

Invalid credentials return `401`. No password recovery endpoint exists.

### `POST /api/auth/logout`

Revokes the current session and clears the session cookie. Response `204`.

### `GET /api/auth/me`

Returns the current account and current survey destination. Response `200`; missing
or invalid session returns `401`.

## Participant survey

### `GET /api/survey/progress`

Returns the server-determined earliest incomplete page or completion state.

Response `200`:

```json
{
  "status": "in_progress",
  "page_id": "page-id",
  "page_position": 2,
  "total_pages": 5
}
```

The completed state is:

```json
{
  "status": "completed"
}
```

### `GET /api/survey/pages/{page_id}`

Returns a page only when it is the participant's earliest incomplete page. The response
includes the page revision and question configuration needed for rendering. Previously
submitted pages return a locked state or `409`; they never return an editable form.

### `POST /api/survey/pages/{page_id}/submissions`

Submits the current page. The backend validates the earliest-incomplete-page rule,
page revision, required responses, idempotency key, and each response format in one
short transaction.

Request:

```json
{
  "page_revision": 3,
  "idempotency_key": "client-generated-unique-key",
  "responses": [
    {
      "question_id": "question-id",
      "value": "answer"
    }
  ]
}
```

Response `201`:

```json
{
  "submission_id": "submission-id",
  "submitted_page_id": "page-id",
  "next": {
    "kind": "survey_page",
    "page_id": "next-page-id"
  }
}
```

For the final page, `next.kind` is `completed`. Repeating the same idempotency key
with the same payload returns the original success. A different payload, stale
revision, non-current page, or already-final page returns `409`.

## Administrator

All administrator endpoints require an authenticated `administrator` role.

### `GET /api/admin/pages`

Returns active survey pages in display order for question placement.

### `POST /api/admin/questions`

Creates a question assigned to an existing page.

Request:

```json
{
  "page_id": "page-id",
  "position": 1,
  "prompt": "Question text",
  "response_format": {
    "kind": "text"
  },
  "required": true
}
```

Response `201` returns the created question and updated page revision. Invalid page
assignments or incomplete question details return `422`; non-administrator access
returns `403`.

## Security and caching requirements

- Session cookies are `HttpOnly`, `Secure` in HTTPS deployments, and `SameSite`-restricted.
- State-changing requests include the CSRF token expected by the current session.
- Survey page and submission responses must not be cached as reusable editable forms.
- Authorization is checked on every backend endpoint; frontend route guards are only
  a usability aid.

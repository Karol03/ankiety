# Survey Field Contract

## Configuration

Question configuration accepts a discriminated `response_format.kind` of:
`text`, `number`, `choice`, `list-choose`, or `scale`. The server rejects malformed
configuration before it is saved. The client exposes only settings relevant to the
selected kind.

## Submission

`POST /api/survey/pages/{page_id}/submissions` continues to accept:

```json
{
  "page_revision": 1,
  "idempotency_key": "request-identity-123",
  "responses": [
    { "question_id": "q1", "value": "answer" }
  ]
}
```

The server validates every response against the current question configuration,
requiredness, question revision, option membership, unit membership, and inclusive
numeric/scale bounds. A rejected request cannot create an accepted partial submission.

## Error behavior

Validation failures retain the existing HTTP status and error envelope. Human-readable
messages are Polish and identify the correction. Existing machine-readable error codes
remain stable unless a new rule requires a new documented code.

## Compatibility

Authored prompts, option labels, unit labels, identifiers, and answer values are
preserved exactly. Replaying a request with the same idempotency key and payload does
not create a second response.

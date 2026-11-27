# Contract: Admin Response Script API

All endpoints require an authenticated administrator session; mutations also require the CSRF header. Non-admin: 403; unauthenticated: 401.

## PUT `/admin/responses/{response_id}/script`
Create or replace the script.

Request: `{ "content": "<string, 1-5000 chars, not whitespace-only>" }`

- 200: `{ "response_id": str, "content": str, "updated_at": str }`
- 404: response not found
- 422: empty/whitespace-only, or longer than 5,000 characters (message states the limit)

## DELETE `/admin/responses/{response_id}/script`
- 200: `{ "response_id": str, "removed": true }`
- 404: response or script not found

## GET `/admin/participants/{participant_id}` (extended)
Each item in `responses` adds:

```json
{ "response_id": "str", "script": { "content": "str", "updated_at": "str" } }
```

`script` is `null` when none is attached. Content is plain text and is never executed server-side.

## Non-goals
No script data on `/survey/*`, `/auth/*` or participant list responses.

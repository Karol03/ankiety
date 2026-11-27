# API Contracts: Admin Statistics Panel

All endpoints require an authenticated administrator session. Mutating requests and
PDF generation require the existing CSRF token. Responses containing participant
statistics use `Cache-Control: no-store`.

## Existing page and question management

- `GET /api/admin/pages` — existing page listing, preserved.
- `POST /api/admin/questions` — extended `response_format` union supporting `text`
  with `max_length`, `number` with `unit`, and `scale` with bounds/labels.

## Statistics configuration

- `GET /api/admin/statistics/configuration`
  - returns selected question IDs, compilation rules, and revision.
- `PUT /api/admin/statistics/configuration`
  - body: selected question IDs, compilation rules, expected revision.
  - returns the saved configuration or a plain validation/conflict error.

## Statistics

- `GET /api/admin/statistics`
  - returns a ready snapshot, an explicit empty state, or an unavailable/error
    response; it never presents stale data as current.
- `POST /api/admin/statistics/refresh`
  - recomputes a snapshot from current stored responses and returns the snapshot.
  - duplicate in-flight refreshes are rejected or coalesced.

## Presentation extraction

- `POST /api/admin/statistics/present`
  - creates a presentation from the selected snapshot and configured rules.
  - OpenAI narrative output is validated before rendering.
- `GET /api/admin/statistics/presentations/{job_id}.pdf`
  - returns `application/pdf` with an attachment filename, `no-store`, and admin
    authorization.
  - no PDF is generated for empty or unavailable datasets.

Errors use the repository's existing structured API error shape. Provider failures,
missing configuration, validation failures, and PDF rendering failures use distinct
stable error codes so the UI can provide actionable retry guidance.

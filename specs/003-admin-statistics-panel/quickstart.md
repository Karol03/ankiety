# Quickstart Validation: Admin Statistics Panel

## Prerequisites

- Python 3.12 and the backend development dependencies.
- Node.js 20 and frontend dependencies.
- A test administrator account.
- For presentation tests, a test-only `OPENAI_API_KEY` or a mocked provider
  boundary; never use a real secret in committed fixtures.

## Backend checks

```powershell
cd backend
python -m pytest
python -m ruff check app tests
python -m mypy app
```

Verify that tests cover:

1. administrator authorization and CSRF on every statistics/configuration endpoint;
2. text limit, numeric unit, and scale validation;
3. completed/incomplete/empty/unavailable aggregation;
4. matching values between the JSON snapshot and generated PDF;
5. OpenAI timeout, refusal, invalid structured output, missing key, and retry paths;
6. PDF generation with long titles, long text, charts, page breaks, and accented
   characters.

## Frontend checks

```powershell
cd frontend
npm run typecheck
npm test -- --run
npm run build
npx playwright test
```

Use the existing test harness to sign in as an administrator, open `/panel`, create
questions using all supported formats, configure selected fields, refresh statistics,
and download a PDF. Confirm a participant receives a denial and remains in the
participant flow.

## Manual browser scenario

1. Start the backend and frontend using the repository's normal development setup.
2. Sign in as an administrator and open `/panel`.
3. Add a text question with a character limit, a numeric question with a unit, and
   a bounded scale question.
4. Select those questions and configure summary rules.
5. Submit representative complete and incomplete responses through the participant
   flow.
6. Refresh statistics and compare headline/question values with the controlled data.
7. Generate and download the PDF; verify event context, extraction time, question
   sections, matching values, visual styling, and no participant identifiers.
8. Repeat at a narrow window and increased zoom; confirm essential controls remain
   reachable.

## Latest local validation record

- Backend: `python -m pytest backend/tests -q` — 27 passed.
- Frontend unit tests: `npm test -- --run` — 7 passed.
- Frontend typecheck: `npm run typecheck` — passed.
- Frontend production build: `npm run build` — passed.
- Playwright: `npx playwright test` — 16 passed.
- Changed backend files: Ruff and mypy passed.
- Full-repository Ruff and mypy retain pre-existing baseline findings in
  unrelated route, import, and exception-handler files; these are intentionally
  isolated from the changed-file gate.
- Docker/Linux PDF rendering and panel JSON-to-PDF text comparison remain
  deployment-environment checks. Docker Desktop was unavailable during this
  validation run, so these checks were not executed on Windows.

# Quickstart: Survey Collection Panel

This guide validates the planned feature end to end. It assumes the source tree
described in `plan.md` has been implemented.

## Prerequisites

- Python 3.12+
- Node.js 20+
- npm
- A persistent local directory for the SQLite database
- A runtime-linked SQLite version of 3.51.3 or later, or a documented fixed backport

## Install and start

From the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e backend
npm ci --prefix frontend
```

Start the backend:

```powershell
python -m uvicorn app.main:app --app-dir backend --reload
```

In another terminal, start the frontend:

```powershell
npm run dev --prefix frontend
```

Open the displayed frontend URL in a mobile-sized browser viewport.

## Automated verification

Run backend checks:

```powershell
python -m pytest backend\tests
```

Run frontend checks:

```powershell
npm run lint --prefix frontend
npm run typecheck --prefix frontend
npm run test --prefix frontend
npm run build --prefix frontend
```

Run browser acceptance tests:

```powershell
npx playwright test frontend\e2e
```

Verify the SQLite runtime:

```powershell
python -c "import sqlite3; print(sqlite3.sqlite_version)"
```

The current validation environment reports SQLite 3.49.1, below the recommended
3.51.3 baseline from `research.md`; deployment should use 3.51.3 or a documented
fixed backport before production use.

## Manual acceptance flow

1. Register a participant and sign in; confirm the first survey page opens.
2. Submit valid answers; confirm the next page opens only after the save succeeds.
3. Use in-app navigation and browser history to revisit the submitted page; confirm it
   is locked and cannot be edited or resubmitted.
4. Leave an incomplete page, sign out, sign in again, and confirm the participant
   resumes at the earliest incomplete page.
5. Submit the final page and confirm the completion state prevents further submissions.
6. Sign in as an administrator, add a question to a selected page, and confirm it is
   visible to a participant who has not submitted that page.
7. Attempt administrator access as a participant; confirm the request is denied.
8. Simulate a failed submission and retry with the same idempotency key; confirm there
   is one page submission and no false advancement.

## Concurrency and recovery validation

- Run approximately 12 concurrent participant submissions and measure that at least
  95% advance within five seconds.
- Submit the same page concurrently from two clients; confirm exactly one final page
  submission exists and both clients receive a consistent final state.
- Force a stale page revision; confirm `409` and no response snapshots are written.
- Exercise a database lock timeout; confirm an explicit retryable error and no claimed
  progression.
- Create an online backup, restore it to a separate file, and verify accounts,
  question configuration, page submissions, and response snapshots are readable.

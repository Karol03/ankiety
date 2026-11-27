# Quickstart Validation: Admin Participant Management

## Prerequisites

- Python 3.12 and backend dependencies.
- Node.js 20 and frontend dependencies.
- A test administrator and participant account.
- A controlled event with at least three configured questions.

## Backend checks

```powershell
python -m pytest backend/tests
python -m ruff check backend/app backend/tests
python -m mypy backend/app
```

Verify:

1. Administrator authorization and CSRF protection on list, profile, and removal.
2. Participant list progress matches controlled submissions.
3. List responses do not contain raw response values.
4. Profile returns responses only for an explicitly selected active participant.
5. Removal atomically deletes response snapshots and page submissions.
6. Removal revokes sessions and prevents new participant submissions.
7. Failed and repeated removal behavior is explicit and safe.
8. Aggregate statistics reflect deleted responses after removal.

The participant contracts are documented in [contracts/api.md](contracts/api.md)
and [contracts/ui.md](contracts/ui.md).

## Frontend checks

```powershell
cd frontend
npm run typecheck
npm test -- --run
npm run build
npx playwright test
```

Verify:

1. The main panel shows the participant list and question progress.
2. Empty, loading, unavailable, and error states are understandable.
3. Response values are absent until a participant profile is opened.
4. Confirmation, cancellation, success, failure, and repeated removal states work.
5. Participants cannot view the list, profile, or removal action.
6. The panel remains usable at narrow widths and increased zoom.

## Controlled end-to-end scenario

1. Create an administrator and participant.
2. Submit answers to a subset of configured questions as the participant.
3. Open `/panel` as administrator and verify progress only.
4. Open the participant profile and verify the submitted response values.
5. Cancel removal and verify the participant and profile remain available.
6. Confirm removal and verify the participant disappears from the active list.
7. Attempt participant access again and verify it is denied.
8. Verify the participant's submissions and response snapshots are deleted and
   aggregate statistics no longer include them.

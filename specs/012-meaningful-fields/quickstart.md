# Quickstart: Meaningful Survey Fields

## Prerequisites

From the repository root:

```powershell
cd C:\Users\karol\OneDrive\Desktop\appka-ankieta\pers-ankieta
```

Install the existing backend and frontend dependencies using the repository's normal
setup. Do not fetch the name list at runtime; the generated local index must be present
before starting the backend.

## Backend validation

Run focused validation:

```powershell
pytest backend\tests\unit\test_response_validation.py backend\tests\integration\test_survey_contract.py backend\tests\integration\test_submission_transactions.py backend\tests\integration\test_auth_contract.py
ruff check backend
```

Verify:

1. Each response format accepts valid configuration and rejects invalid bounds,
   options, units, non-finite numbers, and required empty values.
2. Direct submissions receive the same validation outcome as participant controls.
3. Replaying an idempotent page submission does not create a duplicate response.
4. A name from the generated Polish list is handled case-insensitively according to
   the registration exclusion rule, without loading `NamesDataset`.
5. Failed login responses remain HTTP 401, preserve their error code, and use the exact
   message template in [auth-validation.md](contracts/auth-validation.md).

## Frontend validation

```powershell
cd frontend
npm run typecheck
npm run build
npm test -- --run
npx playwright test e2e\auth.spec.ts e2e\admin.spec.ts e2e\survey.spec.ts
```

Verify at mobile and desktop widths that text, number, choice, searchable-list, and
scale controls expose their configured guidance and block invalid required answers.

## Full delivery checks

From the repository root, run the repository's formatter/linter, backend tests,
frontend typecheck/build/unit tests, and Playwright suite. Record any unavailable
environment dependency and its impact rather than treating a skipped check as a pass.

## Recorded verification

- Backend: `94 passed`; focused name/auth/submission checks also pass.
- Frontend typecheck: passed.
- Frontend build: passed.
- Frontend unit tests: `31 passed`.
- Playwright: `46 passed`.
- `git diff --check`: passed.
- Ruff: changed-file lint passes when excluding the repository's pre-existing
  `B008` dependency-default findings; the full repository lint still reports those
  unrelated baseline findings.

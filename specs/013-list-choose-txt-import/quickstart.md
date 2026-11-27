# Quickstart: Text-File List Import

## Prerequisites

From the repository root:

```powershell
cd C:\Users\karol\OneDrive\Desktop\appka-ankieta\pers-ankieta
```

Use the existing backend and frontend setup. The administrator must be authenticated
and have access to question management.

## Manual validation

1. Open the administrator question editor.
2. Select `Lista wyboru`.
3. Choose a `.txt` file containing one option per line, including blank lines and
   leading/trailing whitespace.
4. Confirm the editor shows the trimmed, ordered options.
5. Save, reopen the question, and verify the same option order.
6. Open the participant survey and verify imported options are searchable/selectable.
7. Repeat with an unsupported extension, duplicate options, an empty file, an
   overlong option, and more than 10,000 options; verify the Polish error and that
   the previous options remain unchanged.

## Automated validation

```powershell
pytest backend\tests\unit\test_response_validation.py backend\tests\integration\test_admin_contract.py
ruff check backend
cd frontend
npm run typecheck
npm run build
npm test -- --run
npx playwright test e2e\admin.spec.ts e2e\survey.spec.ts
```

## Expected outcomes

- Valid `.txt` imports produce one ordered option per non-empty line.
- BOMs and supported line endings are handled.
- Blank lines, duplicates, oversized options, excessive option counts, unreadable
  files, and unsupported extensions are rejected with actionable Polish feedback.
- Invalid or cancelled imports do not alter the saved question.
- Successful saves use the existing JSON question contract and preserve historical
  responses.

## Verification evidence (2026-11-27)

- Backend: `pytest backend\tests` — 115 passed.
- Backend lint: changed-file Ruff check — passed.
- Frontend: `npm run typecheck`, `npm run build`, and `npm test -- --run` — 47 tests passed.
- Browser: `npx playwright test` — 48 tests passed.
- Repository hygiene: `git diff --check` — passed.
- `.specify/extensions.yml` contains no registered hooks.

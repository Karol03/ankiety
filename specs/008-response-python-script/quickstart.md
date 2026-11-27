# Quickstart: Validating Admin Python Script on Response

## Prerequisites
- Backend and frontend dependencies installed (see `scripts/install-and-verify.sh`).
- Seeded data with an administrator and a participant who has submitted answers (`backend/scripts/seed.py`).

## Automated checks
```powershell
cd backend; python -m pytest; ruff check .; mypy app
cd ..\frontend; npm test; npx tsc --noEmit; npm run build
```

## Manual scenarios
1. Sign in as administrator, open a participant profile, add a script to one response, save → it is shown with indentation preserved (US1, SC-002).
2. Edit and save → new text replaces old; remove with confirmation → no script (US2).
3. Only the edited response shows the "Script" marker (US3).
4. Save empty text and 5,001 characters → rejected with message; typed text kept (FR-003).
5. Enter `<b>x</b>` → displayed literally (FR-006).
6. Participant/guest calls the endpoints in [contracts](contracts/admin-response-script.md) → 401/403; survey responses contain no script (FR-002, FR-009).
7. Remove the participant, then query `response_scripts` → no rows for them (FR-008).

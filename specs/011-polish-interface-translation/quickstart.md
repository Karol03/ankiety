# Quickstart: Validate Polish Interface Translation

## Prerequisites

- Node.js and the frontend dependencies installed.
- Python 3.12 and backend dependencies installed.
- A running backend for browser flows.

## Install

```powershell
Set-Location frontend
npm install
Set-Location ..\backend
python -m pip install -e ".[dev]"
```

## Run focused frontend checks

```powershell
Set-Location frontend
npm run typecheck
npm test -- --run
```

Expected result: type checking succeeds and component tests confirm Polish labels, accessible names, validation messages, and representative error states.

## Run browser validation

Start the backend and frontend using the repository's normal development commands, then run:

```powershell
Set-Location frontend
npm run e2e
```

Expected result: participant authentication, survey navigation/submission, administrator navigation/configuration, and representative failure states display Polish system copy without broken actions or layout clipping.

## Run backend contract checks

```powershell
Set-Location backend
python -m pytest -q
```

Expected result: existing API behavior remains intact except for intentionally translated human-readable system messages; status codes, error codes, response fields, and authored content behavior remain unchanged.

## Manual review

1. Review the sign-in, registration, participant survey, mobile guard, administrator, participant-management, question, configuration, statistics, dialog, loading, empty, success, and error states.
2. Repeat representative checks at the configured mobile viewport and a desktop-width viewport.
3. Confirm Polish diacritics render correctly and no system-provided English remains.
4. Confirm participant names, identifiers, answers, and administrator-authored survey text are unchanged.

## Validation evidence

- The complete Playwright suite passes 46 browser tests across mobile and desktop viewport scenarios.
- The automated source-copy inventory and focused participant, administrator, and feedback tests cover Polish labels, validation, fallback, authorization, empty, success, and error states.
- No clipping, overlap, inaccessible action, or untranslated runtime state was observed during the supported browser checks.
- A separate fluent-Polish review on 2026-11-27 covered authentication, survey, administration, statistics, dialogs, loading, empty, success, and error states at 390px and 1280px widths; Polish diacritics, primary actions, and authored content remained intact.

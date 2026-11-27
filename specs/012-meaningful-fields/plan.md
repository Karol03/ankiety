# Implementation Plan: Meaningful Survey Fields

**Branch**: `012-meaningful-fields` | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-meaningful-fields/spec.md`

## Summary

Extend the existing survey response-format implementation so every supported question
type has explicit, persisted configuration, participant-side controls, and identical
client/server validation. Keep authored content unchanged and preserve existing
authentication, progression, response, and idempotency contracts. Replace the massive
`NamesDataset` fallback with a repository-owned index generated from the Polish first-name
list in `denmats/imiona_polskie`; the registration `Imie` value is checked
case-insensitively against that source according to the requested exclusion rule. Failed
login attempts will retain the existing machine-readable error code while displaying
`Nie możemy potwierdzić twojej tożsamości (<response error code>).`.

## Technical Context

**Language/Version**: Python 3.12; TypeScript 5.7

**Primary Dependencies**: FastAPI, Pydantic, SQLite, React 18, Vite 6, Vitest 2, Playwright 1.49

**Storage**: Existing SQLite survey/account tables and JSON response-format payloads; a
small checked-in generated Polish-name index under `backend/app/data/`

**Testing**: pytest, Ruff, frontend typecheck/build, Vitest, Playwright

**Target Platform**: Browser client with a Python web service on Linux and Windows development environments

**Project Type**: Full-stack web application

**Performance Goals**: Field validation and registration name checks must remain local and
fast enough to complete within normal request latency; the name index must not require
network access or load the full external dataset library

**Constraints**: Preserve existing response JSON shapes, status codes, CSRF/session
behavior, question revisions, idempotency behavior, Polish UI copy, and authored survey
content. Numeric and scale bounds are inclusive. Login failures must expose the existing
machine-readable response error code in the exact Polish message template.

**Scale/Scope**: Five response formats, administrator configuration, participant answer
flow, direct-request enforcement, response persistence/statistics, authentication
registration-name validation, and focused regression/browser coverage

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Clear, Cohesive Design**: PASS. Reuse the existing response-format validation
  boundary and isolate the name-list loading/indexing concern from account creation.
- **II. Explicit Contracts and Safe Changes**: PASS. Document response formats, validation
  errors, name-source behavior, and login error text in contracts; retain existing codes
  and envelopes.
- **III. Automated Tests for Behavior**: PASS. Plan includes unit, integration, and
  browser tests for each new validation path and the name/login regressions.
- **IV. Verification Before Delivery**: PASS. Quickstart records formatter/linter,
  typecheck, build, backend, frontend, and Playwright checks.
- **V. Maintainable Simplicity**: PASS. Use a compact generated name index rather than
  the large dependency; do not introduce a new localization or persistence layer.

## Project Structure

### Documentation (this feature)

```text
specs/012-meaningful-fields/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── auth-validation.md
│   └── survey-fields.md
├── quickstart.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── api/
│   │   ├── messages.py
│   │   └── routes/
│   │       └── auth.py
│   ├── data/
│   │   └── polish_first_names.txt
│   ├── schemas/
│   │   ├── auth.py
│   │   └── survey.py
│   ├── services/
│   │   ├── account_service.py
│   │   ├── auth_service.py
│   │   ├── credential_validation.py
│   │   ├── response_validation.py
│   │   └── submission_service.py
│   └── scripts/
│       └── build_name_index.py
└── tests/
    ├── integration/
    │   ├── test_auth_contract.py
    │   ├── test_submission_transactions.py
    │   └── test_survey_contract.py
    ├── security/
    │   └── test_auth_security.py
    └── unit/
        └── test_response_validation.py

frontend/
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   └── QuestionEditor.tsx
│   │   └── survey/
│   │       ├── QuestionField.tsx
│   │       └── responseFormats.ts
│   ├── pages/
│   │   └── admin/
│   │       └── AdminQuestionsPage.tsx
│   ├── services/
│   │   └── surveyClient.ts
│   └── types/
│       └── api.ts
├── tests/
│   ├── adminPages.test.tsx
│   └── surveyPages.test.tsx
└── e2e/
    ├── admin.spec.ts
    ├── auth.spec.ts
    └── survey.spec.ts
```

**Structure Decision**: Use the existing two-part `backend/` and `frontend/`
application structure. Backend schemas and services remain the source of truth for
persisted configuration and direct-request validation; frontend components mirror those
contracts for immediate guidance and usability.

## Phase 0: Research

Research decisions are recorded in [research.md](./research.md):

1. Use the upstream `imiona_polskie.csv` list as the source, normalize entries with
   Unicode-aware case folding, and check in only the normalized generated index.
2. Keep the existing `invalid_name` registration error contract while replacing the
   heavyweight dataset fallback.
3. Keep login failures at HTTP 401 with the existing response error code, but format the
   visible message with the exact requested Polish template.
4. Enforce all response rules at the shared backend validation boundary and mirror
   them in the participant/admin controls.

## Phase 1: Design

The design artifacts define the persisted response-format shapes, name-source metadata,
error contracts, and runnable validation scenarios:

- [data-model.md](./data-model.md)
- [contracts/survey-fields.md](./contracts/survey-fields.md)
- [contracts/auth-validation.md](./contracts/auth-validation.md)
- [quickstart.md](./quickstart.md)

## Complexity Tracking

No constitution violations require justification.

# Implementation Plan: Registration with Name, Username and Password

**Branch**: `010-email-registration-login` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Planning directive: the user provides a name, a username and a password. The name is a sequence of letters validated with the Python `names-dataset` library; an already-registered name is rejected with "This name already exists". The password is scored with `zxcvbn`; score 0–1 is rejected with "The provided password is already in use".

## Summary

Extend the existing participant registration (`POST /auth/register`) with a required `name`, keep the current `identifier` as the username used for login, and add two validators: a name validator (letters only, known to `names-dataset`, unique case-insensitively) and a password-strength validator (`zxcvbn` score ≥ 2). Messages are returned as stable error codes with the exact required text.

**Spec divergence (needs reconciliation)**: `spec.md` describes an email as the login identifier. This directive uses a username and adds names-dataset validation, name uniqueness and zxcvbn strength. The plan follows the directive; `spec.md` (email stories, FR-003/FR-004/FR-005/FR-009) should be updated via `/speckit-clarify` before `/speckit-tasks`. Name uniqueness conflicts with spec FR-009 ("need not be unique"); the directive wins.

## Technical Context

**Language/Version**: Python 3.12 (backend), TypeScript/React (frontend)

**Primary Dependencies**: FastAPI, Pydantic 2, argon2-cffi; new: `names-dataset`, `zxcvbn`

**Storage**: SQLite; new migration adds `accounts.name`, `accounts.name_normalized` and a partial unique index

**Testing**: pytest (`backend/tests`), vitest (`frontend/tests/unit/authPages.test.tsx`)

**Target Platform**: Web app (mobile-first, existing)

**Project Type**: web-service + frontend

**Performance Goals**: Registration < 1 s server-side; `names-dataset` loaded once lazily and cached

**Constraints**: `names-dataset` memory footprint and slow first load (see research.md R1); registration must stay atomic under double submit

**Scale/Scope**: Event-scale participant counts; one endpoint, one migration, two validators, one new form field

## Constitution Check

*GATE: pass before Phase 0; re-checked after Phase 1.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Clear, cohesive design | Pass | Validators in one module `app/services/credential_validation.py`; `account_service` orchestrates |
| II. Explicit contracts / safe changes | Pass | [contracts/auth-register.md](contracts/auth-register.md); `name` becomes required for new registrations (documented break); existing accounts keep NULL name |
| III. Automated tests | Pass | Unit tests for validators, integration tests for endpoint, frontend form test |
| IV. Verification before delivery | Pass | ruff, mypy, pytest, tsc, vitest in [quickstart.md](quickstart.md) |
| V. Simplicity | Pass | Reuses `identifier` as username; no new tables |

Post-design re-check: Pass, no Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/010-email-registration-login/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── auth-register.md
└── tasks.md             # created later by /speckit-tasks
```

### Source Code (repository root)

```text
backend/
├── migrations/002_account_name.sql          # new
├── pyproject.toml                           # + names-dataset, zxcvbn
├── app/
│   ├── schemas/auth.py                      # RegisterRequest (name, identifier, password)
│   ├── services/credential_validation.py    # new: name + password validators
│   ├── services/account_service.py          # create_participant(name, identifier, password)
│   ├── api/routes/auth.py                   # register uses RegisterRequest
│   └── auth/service.py                      # normalize_name helper
└── tests/
    ├── unit/test_credential_validation.py   # new
    └── integration/test_auth_contract.py    # extended

frontend/
├── src/pages/auth/RegisterPage.tsx          # + name field, show server message
└── tests/unit/authPages.test.tsx            # extended
```

**Structure Decision**: Existing web-application layout (`backend/` + `frontend/`); extends current auth modules only.

## Complexity Tracking

No violations.

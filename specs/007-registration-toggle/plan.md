# Implementation Plan: Admin Registration Toggle

**Branch**: `007-registration-toggle` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/007-registration-toggle/spec.md`

## Summary

Add a single global registration setting (enabled flag plus optional expiry
timestamp). Admins change it from the Configuration section of the panel,
optionally choosing a duration after which registration closes automatically.
Expiry is evaluated lazily on every read (no scheduler). The registration
endpoint rejects requests while closed with a `registration_closed` error whose
message is "We don't want you here. Get out of here."; the registration page
and login link consult a public status endpoint and show the same message.

## Technical Context

**Language/Version**: TypeScript 5.7, React 18, Python 3.12

**Primary Dependencies**: FastAPI, Pydantic, sqlite3 (stdlib), React/Vite

**Storage**: Existing SQLite DB; new single-row `registration_settings` table in `backend/migrations/001_initial.sql` (idempotent `CREATE TABLE IF NOT EXISTS` + `INSERT OR IGNORE` default)

**Testing**: pytest (unit + integration), Vitest/React Testing Library, Playwright

**Target Platform**: Web (desktop admin, mobile participants)

**Project Type**: React frontend with FastAPI web service

**Performance Goals**: One single-row read per registration/status request

**Constraints**: Server is the source of truth for the closed state and clock; existing sign-in/sessions unaffected; admin-only + CSRF for changes; no background jobs

**Scale/Scope**: 1 table, 1 service module, 3 endpoints, 1 admin component, register/login UI tweaks

## Constitution Check

| Principle | Gate | Result |
|-----------|------|--------|
| I. Clear, Cohesive Design | One `registration_service` owns state + expiry logic | PASS |
| II. Explicit Contracts and Safe Changes | Contracts in [contracts/api.md](contracts/api.md); default open preserves behavior | PASS |
| III. Automated Tests for Behavior | Unit (expiry), integration (API), frontend, e2e planned | PASS |
| IV. Verification Before Delivery | pytest, ruff, vitest, tsc, build, Playwright | PASS |
| V. Maintainable Simplicity | Lazy expiry, no scheduler, no audit log | PASS |

Re-check after design: still PASS; no violations.

## Project Structure

### Documentation (this feature)

```text
specs/007-registration-toggle/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── api.md
└── tasks.md              # Created by /speckit-tasks
```

### Source Code (repository root)

```text
backend/
├── migrations/001_initial.sql              # + registration_settings
├── app/
│   ├── schemas/registration.py             # new
│   ├── services/registration_service.py    # new
│   └── api/routes/
│       ├── admin.py                        # + GET/PUT /admin/registration
│       └── auth.py                         # + status endpoint; guard /register
└── tests/{unit,integration}/

frontend/src/
├── components/admin/RegistrationControl.tsx  # new, rendered in AdminConfigurationPage
├── pages/auth/{RegisterPage,LoginPage}.tsx   # closed notice
├── services/{adminClient,authClient}.ts
├── types/api.ts
└── App.tsx                                    # fetch status
```

**Structure Decision**: Extend the existing two-part web app following the
existing route/service/schema layering.

## Complexity Tracking

No violations.

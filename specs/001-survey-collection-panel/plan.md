# Implementation Plan: Survey Collection Panel

**Branch**: `001-survey-collection-panel` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-survey-collection-panel/spec.md`

## Summary

Deliver a mobile-only participant survey flow with registration, sign-in, sequential
irreversible page submissions, and an administrator question-placement panel. Use a
single repository with a React/TypeScript/Vite frontend and FastAPI/Python backend,
sharing an explicit JSON/OpenAPI contract. Persist accounts, survey configuration,
immutable page submissions, and session state in SQLite with transaction boundaries
that serialize competing submissions safely for the expected small workload.

## Technical Context

**Language/Version**: Python 3.12; TypeScript 5.x; Node.js 20+

**Primary Dependencies**: React, Vite, FastAPI, Pydantic, SQLite, Argon2id password
hashing, pytest, and Playwright

**Storage**: SQLite on persistent local storage; WAL mode, foreign keys enabled per
connection, bounded busy timeout, and online backup/restore validation

**Testing**: Frontend unit/component tests, FastAPI integration tests against an
isolated file-backed SQLite database, and Playwright mobile-viewport acceptance tests

**Target Platform**: Mobile browser for the participant panel; modern browser for the
administrator panel; Python web server on a single host with persistent disk

**Project Type**: Web application with frontend and backend

**Performance Goals**: At least 95% of successful page submissions advance within
5 seconds under approximately 12 concurrent users; sign-in reaches the first page
within 30 seconds for at least 95% of valid attempts

**Constraints**: Submitted pages are immutable; the server, not browser navigation,
determines the earliest incomplete page; no password recovery in the initial release;
mobile-only participant experience; SQLite permits one writer at a time, so write
transactions MUST be short and lock failures MUST be surfaced explicitly

**Scale/Scope**: Up to roughly 12 concurrent users, one survey configuration, participant
authentication and completion, and administrator question creation/placement

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Clear, Cohesive Design**: PASS. Frontend, backend, persistence, authentication,
  and survey progression have separate responsibilities.
- **Explicit Contracts and Safe Changes**: PASS. API request/response/error contracts
  and immutable submission invariants are documented in `contracts/api-contract.md`.
- **Automated Tests for Behavior**: PASS. The plan includes unit, integration,
  concurrency, and mobile-browser acceptance coverage.
- **Verification Before Delivery**: PASS. `quickstart.md` defines formatting,
  linting, type checking, builds, tests, and SQLite runtime checks.
- **Maintainable Simplicity**: PASS. A single repository and SQLite are selected for
  the stated scale; PostgreSQL or separate services are deferred unless workload
  evidence invalidates the assumptions.

No constitutional violations require complexity tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-survey-collection-panel/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── api-contract.md
├── quickstart.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── api/
│   │   ├── routes/
│   │   └── dependencies.py
│   ├── auth/
│   ├── db/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   └── main.py
├── migrations/
├── tests/
│   ├── integration/
│   ├── unit/
│   └── concurrency/
└── pyproject.toml
frontend/
├── src/
│   ├── components/
│   ├── pages/
│   │   ├── auth/
│   │   ├── survey/
│   │   └── admin/
│   ├── services/
│   ├── types/
│   └── App.tsx
├── tests/
│   └── unit/
├── e2e/
├── package.json
└── vite.config.ts
shared/
└── generated-api-types/
```

**Structure Decision**: Use a two-application web structure in one repository.
`backend/` owns authentication, authorization, validation, progression, persistence,
and OpenAPI. `frontend/` owns participant/admin views and client state. `shared/`
contains generated TypeScript API types and is not an independent deployable service.
Vite proxies `/api` to FastAPI during development; production uses same-origin API
requests to avoid unnecessary cross-origin complexity.

## Complexity Tracking

No violations. The selected structure satisfies the feature without introducing
additional projects or abstractions that require constitutional justification.

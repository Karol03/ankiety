# Implementation Plan: Admin Statistics Panel

**Branch**: `003-admin-statistics-panel` | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-admin-statistics-panel/spec.md`

## Summary

Add a desktop-first administrator workspace at `/panel` that preserves question
management, adds response-format configuration, calculates consistent server-side
statistics, and exports an administrator-only, website-styled PDF. The backend will
persist statistics configuration and snapshots in SQLite, use existing session and
CSRF authorization, and call OpenAI only for bounded structured narrative content.
Trusted aggregates, labels, and charts remain deterministic and are rendered into a
server-side HTML template by WeasyPrint.

## Technical Context

**Language/Version**: Python 3.12; TypeScript 5.7

**Primary Dependencies**: FastAPI, Pydantic 2, SQLite, React 18, Vite, WeasyPrint,
OpenAI Python client

**Storage**: SQLite migrations under `backend/migrations`; generated PDFs are
returned directly and are not persisted by default

**Testing**: pytest/pytest-asyncio, Vitest, Playwright, TypeScript check, production
build, Ruff and mypy where configured

**Target Platform**: Linux Docker image based on Debian Bookworm; PC browser first,
responsive fallback for narrower windows

**Project Type**: Full-stack web application

**Performance Goals**: statistics refresh should complete without holding a database
transaction open during remote work; PDF generation and AI calls must have explicit
bounded timeouts; repeated actions must be disabled while in flight

**Constraints**: administrator-only access; CSRF protection for mutations and export;
no participant identifiers or raw answers sent to OpenAI; `OPENAI_API_KEY` remains
server-side and is loaded from `/opt/.env` or deployment environment; no stale data
must be reported as current; generated PDF must use the existing ivory, forest,
brass, stone, and charcoal visual language

**Scale/Scope**: one current event, configured questions, existing SQLite dataset,
administrator panel and statistics export; no cross-event reporting or participant
workflow changes

## Constitution Check

All five constitutional principles pass before implementation:

- **I. Clear, Cohesive Design**: separate admin routing, question configuration,
  aggregation, AI narrative, and PDF rendering modules with explicit contracts.
- **II. Explicit Contracts and Safe Changes**: extend response-format unions and
  add versioned API/data contracts while preserving existing question formats.
- **III. Automated Tests for Behavior**: add focused backend, frontend, integration,
  PDF, authorization, empty-state, and failure-path tests.
- **IV. Verification Before Delivery**: run backend tests, frontend tests, type check,
  build, and configured lint/format checks.
- **V. Maintainable Simplicity**: deterministic aggregation and rendering are kept
  independent from the optional AI narrative; no background job system is added for
  the initial synchronous export flow.

No gate violations require complexity tracking.

## Project Structure

### Documentation

```text
specs/003-admin-statistics-panel/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── api.md
│   └── ui.md
├── quickstart.md
└── tasks.md
```

### Source Code

```text
backend/
├── app/
│   ├── api/routes/admin.py
│   ├── models/
│   ├── schemas/
│   ├── services/
│   │   ├── admin_service.py
│   │   ├── statistics_service.py
│   │   ├── presentation_service.py
│   │   └── pdf_service.py
│   └── templates/statistics/
├── migrations/
└── tests/
    ├── unit/
    └── integration/

frontend/
├── src/
│   ├── pages/admin/
│   ├── components/
│   ├── services/
│   └── types/
└── e2e/
```

**Structure Decision**: Extend the existing single FastAPI service and React/Vite
frontend. `/panel` is a client route served by the existing frontend catch-all;
administrator data remains under `/api/admin`. PDF HTML templates and rendering
stay server-side so browser assets and secrets cannot affect the export boundary.

## Design Phases

### Phase 0: Research

- Resolve OpenAI API, privacy, structured-output, timeout, and secret-loading
  decisions in `research.md`.
- Resolve PDF renderer, CSS reuse, asset restrictions, and container dependency
  decisions in `research.md`.
- Resolve response-format and statistics consistency rules.

### Phase 1: Design and Contracts

- Define response-format, statistics configuration, snapshot, and presentation
  entities in `data-model.md`.
- Define admin API and `/panel` UI contracts in `contracts/`.
- Define backend/frontend/PDF validation scenarios in `quickstart.md`.
- Re-check constitution gates after design.

### Phase 2: Implementation Handoff

The subsequent `/speckit-tasks` command will turn these artifacts into dependency-
ordered implementation tasks. The implementation must preserve existing question
formats and participant behavior while adding the administrator-only workflow.

## Constitution Check After Design

The design remains compliant. The AI integration is isolated behind a service
interface, deterministic aggregates remain authoritative, secrets remain server
side, and the PDF renderer is constrained to trusted templates and local assets.
The new dependencies are directly required by the requested OpenAI-generated,
visually consistent PDF and are covered by explicit tests and deployment notes.

## Complexity Tracking

No constitutional violations. The AI and PDF dependencies are directly required by
the requested presentation workflow; deterministic aggregation remains the source
of truth and avoids introducing a job queue or separate reporting service.

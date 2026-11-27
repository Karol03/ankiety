# Implementation Plan: Polish Interface Translation

**Branch**: `011-polish-interface-translation` | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-polish-interface-translation/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Translate all system-provided visible website copy into Polish across participant and administrator workflows, including validation, loading, error, accessibility, and document metadata text, while preserving authored content and stable API contracts. Use existing React/TypeScript surfaces with a small shared typed copy convention and translate backend-generated user messages at their source rather than adding a general-purpose localization dependency.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript 5.7 / React 18 frontend; Python 3.12 backend

**Primary Dependencies**: Vite 6, Vitest 2, Playwright 1.49, FastAPI, Pydantic, Uvicorn

**Storage**: N/A for translation copy; existing SQLite-backed domain data is unchanged

**Testing**: Vitest component tests, Playwright browser tests, pytest backend contract tests, TypeScript typecheck

**Target Platform**: Browser frontend on supported mobile and desktop widths, with the existing Python web service

**Project Type**: Full-stack web application

**Performance Goals**: Translation lookup and rendering must not add noticeable delay to existing navigation or form interaction; preserve current request and page responsiveness

**Constraints**: Polish is the only required locale; preserve authored content and API status/code/field contracts; avoid clipping and inaccessible actions at supported widths; do not add a localization dependency without demonstrated need

**Scale/Scope**: All current frontend pages/components and document metadata, all backend-generated user-facing messages, participant and administrator workflows, and their loading/empty/success/error states

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Research Gates

- **I. Clear, Cohesive Design**: PASS — use one consistent system-copy convention and keep authored content separate.
- **II. Explicit Contracts and Safe Changes**: PASS — preserve routes, status codes, response fields, and machine-readable error codes.
- **III. Automated Tests for Behavior**: PASS — plan includes focused component, browser, and API contract coverage.
- **IV. Verification Before Delivery**: PASS — quickstart identifies typecheck, frontend tests, browser tests, backend tests, and visual review.
- **V. Maintainable Simplicity**: PASS — no new localization dependency; reuse existing frontend/backend test structure.

### Post-Design Gates

- **I. Clear, Cohesive Design**: PASS — the design separates reusable system copy from authored content and keeps translation responsibilities explicit.
- **II. Explicit Contracts and Safe Changes**: PASS — the UI contract preserves existing API shapes and machine-readable error identifiers.
- **III. Automated Tests for Behavior**: PASS — the design includes component, browser, and backend contract validation for happy paths and failure states.
- **IV. Verification Before Delivery**: PASS — quickstart covers typecheck, tests, browser checks, and visual review.
- **V. Maintainable Simplicity**: PASS — the design adds no locale framework or persistence model and reuses current project structure.

## Project Structure

### Documentation (this feature)

```text
specs/011-polish-interface-translation/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── api/
│   ├── auth/
│   ├── schemas/
│   └── services/
└── tests/
    ├── integration/
    ├── security/
    └── unit/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
├── tests/
└── e2e/
```

**Structure Decision**: Keep the existing split web application. Frontend copy and
presentation changes live under `frontend/src`, frontend verification under
`frontend/tests` and `frontend/e2e`, backend-generated user messages under
`backend/app`, and API regression coverage under `backend/tests`.

## Complexity Tracking

No constitution violations or additional architectural complexity are introduced.

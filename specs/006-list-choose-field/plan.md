# Implementation Plan: List-Choose Field

**Branch**: `006-list-choose-field` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-list-choose-field/spec.md`

## Summary

Add a new `list-choose` response-format kind for large, ordered option sets. Administrators
configure the options and reuse the existing `required` flag to make the question skippable.
Participants use a quick-search field above a bounded, scrollable single-selection list.
The selected option remains a string response so existing submission storage, response
lifecycles, and generic response views remain compatible.

## Technical Context

**Language/Version**: Python 3.12; TypeScript 5.7

**Primary Dependencies**: FastAPI, Pydantic, SQLite, React 18, Vite

**Storage**: SQLite; response formats and response values are stored as JSON/text in
existing question and response records

**Testing**: pytest, frontend unit tests, Playwright browser tests, TypeScript typecheck,
production build

**Target Platform**: FastAPI backend and responsive browser frontend, including supported
narrow mobile viewports and desktop administrator screens

**Project Type**: Web application

**Performance Goals**: Render and filter at least 100 options without expanding the page
excessively or requiring a network request per keystroke

**Constraints**: Preserve existing response-format contracts and response persistence;
single selection only; no speculative database migration; clear server-side validation;
mobile and keyboard usability

**Scale/Scope**: One new question format across administrator configuration, participant
rendering, backend validation, submission, statistics, and focused regression coverage

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The design passes the constitution gates:

- **Clear, Cohesive Design**: extend the existing response-format and question-field
  boundaries; keep filtering/selection behavior local to the new field branch.
- **Explicit Contracts and Safe Changes**: add `list-choose` to the discriminated
  backend/frontend contracts and document option normalization, requiredness, and errors.
- **Automated Tests for Behavior**: add focused backend, frontend, and browser coverage
  for configuration, filtering, single selection, optional omission, invalid values,
  keyboard/mobile access, and statistics.
- **Verification Before Delivery**: run backend tests, frontend unit tests, Playwright,
  typecheck, build, and repository formatting/linting commands applicable to touched code.
- **Maintainable Simplicity**: reuse `required`, string response storage, existing
  submission flow, and statistics distribution shape; avoid a new persistence model.

## Project Structure

### Documentation (this feature)

```text
specs/006-list-choose-field/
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
│   ├── schemas/
│   ├── services/
│   └── api/
└── tests/
    ├── unit/
    └── integration/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── types/
├── tests/
│   └── unit/
└── e2e/
```

**Structure Decision**: Use the existing two-part web application structure. Backend
schemas and services define the durable response contract and validation; frontend admin
and survey components provide configuration and interaction; existing API client and
questionnaire response flows remain the integration seams.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | The feature fits the existing backend/frontend boundaries. |

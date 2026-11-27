# Implementation Plan: Admin Participant Management

**Branch**: `004-admin-participant-management` | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-admin-participant-management/spec.md`

## Summary

Add a participant-management workspace to the administrator panel. The main view
lists active participants and answered-question progress without exposing response
values. Selecting a participant opens a profile view where the administrator can
inspect that participant's responses. Confirmed removal permanently deletes the
participant's response records, revokes access, and removes the participant from
active administration views.

The implementation extends the existing FastAPI/React application, reuses
administrator sessions and CSRF protection, performs deletion in one transaction,
and keeps participant response details behind an explicit profile action.

## Technical Context

**Language/Version**: Python 3.12; TypeScript 5.7

**Primary Dependencies**: FastAPI, Pydantic 2, SQLite, React 18, Vite

**Storage**: Existing SQLite accounts, sessions, page submissions, response
snapshots, survey pages, and survey questions tables

**Testing**: pytest, Vitest, Playwright, TypeScript check, production build,
Ruff, and mypy where configured

**Target Platform**: Debian-based Linux deployment; PC browser first with a
responsive narrower-window fallback

**Project Type**: Full-stack web application

**Performance Goals**: Participant list and profile load within normal panel
interaction latency for the current event; removal completes as one bounded
database transaction without remote work

**Constraints**: Administrator-only access; CSRF protection for removal; response
values are not returned in the list view; profile access requires an explicit
participant selection; removal permanently deletes participant responses and
revokes access; no stale participant or response data after successful removal

**Scale/Scope**: Current event, active participants, configured questions, and
existing SQLite response records; no bulk removal, restoration, cross-event
management, or participant-facing changes

## Clarification Applied

The planning input adds two intentional behavior decisions:

1. The participant list exposes progress only. Response values are fetched only
   after the administrator opens that participant's profile.
2. Removal is destructive for participant response data. The removal transaction
   deletes response snapshots and page submissions, revokes sessions, and marks
   the account inactive or removed. Aggregate statistics subsequently reflect the
   deleted records.

These decisions supersede the earlier draft assumption in `spec.md` that
historical response records would be preserved; implementation tasks must update
the specification wording before final task generation.

## Constitution Check

All five constitutional principles pass before research:

- **I. Clear, Cohesive Design**: list, profile, deletion, and authorization
  responsibilities remain separate.
- **II. Explicit Contracts and Safe Changes**: list/profile/removal response
  shapes, destructive semantics, and error states will be documented and tested.
- **III. Automated Tests for Behavior**: unit, integration, and browser coverage
  will cover progress, profile privacy, deletion, authorization, retries, and
  concurrency.
- **IV. Verification Before Delivery**: backend/frontend tests, type checks,
  builds, and configured quality checks are included in validation.
- **V. Maintainable Simplicity**: reuse existing account/session/submission
  services and use one transaction rather than introducing a deletion job system.

No gate violations require complexity tracking.

## Research Plan

Phase 0 will resolve:

- Existing participant/account/session deletion and authorization patterns.
- SQLite foreign-key and transaction behavior for deleting submissions and
  response snapshots safely.
- API/UI patterns for profile disclosure and destructive confirmation.
- Statistics behavior after response deletion.

## Project Structure

### Documentation

```text
specs/004-admin-participant-management/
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
│   │   ├── account_service.py
│   │   ├── admin_service.py
│   │   └── participant_service.py
│   └── db/
├── migrations/
└── tests/
    ├── unit/
    └── integration/

frontend/
├── src/
│   ├── pages/admin/
│   ├── components/admin/
│   ├── services/
│   └── types/
└── e2e/
```

**Structure Decision**: Extend the existing FastAPI service and React/Vite panel.
Participant list/profile/removal APIs remain under `/api/admin`; the participant
profile is a panel subview rather than a separate application route.

## Implementation Phases

### Phase 0: Research

Document existing account/session/submission relationships, deletion safeguards,
and statistics implications in `research.md`.

### Phase 1: Design and Contracts

Define participant list/profile/removal entities and state transitions in
`data-model.md`; document API and panel contracts in `contracts/`; provide
end-to-end validation scenarios in `quickstart.md`.

### Phase 2: Implementation Handoff

`/speckit-tasks` will create dependency-ordered tasks for persistence, APIs,
profile disclosure, destructive removal, authorization, tests, and validation.

## Post-Design Constitution Check

The design remains compliant. Destructive removal is explicit, transactional, and
covered by authorization and regression tests; profile disclosure is narrower than
the list view; no new background processing or unrelated storage system is needed.

## Complexity Tracking

No constitutional violations.

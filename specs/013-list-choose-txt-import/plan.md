# Implementation Plan: Import Selection Options from Text Files

**Branch**: `013-list-choose-txt-import` | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-list-choose-txt-import/spec.md`

## Summary

Allow administrators to populate a `list-choose` question from a `.txt` file, treating
each non-empty line as one ordered option. The browser will read and validate the file
into the existing question editor draft, while the existing JSON save flow remains the
only persistence path. Shared backend and frontend validation will enforce the same
option rules and retain existing response and revision contracts.

## Technical Context

**Language/Version**: Python 3.12; TypeScript 5.7

**Primary Dependencies**: FastAPI, Pydantic, SQLite, React 18, Vite 6, Vitest 2,
Playwright 1.49

**Storage**: Existing SQLite survey-question records with JSON response-format
configuration; no uploaded file is stored.

**Testing**: pytest, Ruff, frontend typecheck/build, Vitest, Playwright

**Target Platform**: Browser client with the existing Python web service on Linux and
Windows development environments

**Project Type**: Full-stack web application

**Performance Goals**: Import and validate a 10,000-line file within normal editor
interaction latency without a network request; save uses the existing question
request path.

**Constraints**: Only `.txt` files are accepted; one line is one candidate option;
blank lines are ignored; options are trimmed and case-insensitively unique; invalid
imports must not replace the saved or current draft list; existing authentication,
CSRF, authorization, JSON envelopes, revisions, authored content, and responses are
preserved.

**Scale/Scope**: One administrator-facing import control for `list-choose` questions,
with shared validation for up to 10,000 options and 256 characters per option. No
multipart endpoint, file storage, scheduled import, or import for other formats.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Clear, Cohesive Design**: PASS. File parsing is isolated in the existing editor
  boundary and reuses the established response-format validation.
- **II. Explicit Contracts and Safe Changes**: PASS. Import rules, limits, failure
  behavior, and preservation guarantees are documented in contracts without changing
  the save envelope.
- **III. Automated Tests for Behavior**: PASS. Unit, integration, component, and
  browser tests cover valid imports, malformed files, limits, ordering, and unchanged
  saved state.
- **IV. Verification Before Delivery**: PASS. Quickstart includes backend tests/Ruff,
  frontend typecheck/build/unit tests, Playwright, and diff validation.
- **V. Maintainable Simplicity**: PASS. No new upload API or storage layer is added;
  the existing JSON persistence path is reused.

## Project Structure

### Documentation (this feature)

```text
specs/013-list-choose-txt-import/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── list-import.md
│   └── admin-question-contract.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── api/
│   │   └── messages.py
│   ├── schemas/
│   │   └── survey.py
│   ├── services/
│   │   ├── admin_service.py
│   │   └── response_validation.py
│   └── ...
└── tests/
    ├── integration/
    │   └── test_admin_contract.py
    └── unit/
        └── test_response_validation.py

frontend/
├── src/
│   ├── pages/admin/
│   │   └── AdminQuestionsPage.tsx
│   ├── components/admin/
│   │   └── QuestionEditor.tsx
│   └── ...
├── tests/
│   └── adminPages.test.tsx
└── e2e/
    └── admin.spec.ts
```

**Structure Decision**: Extend the existing backend schema/service validation and
administrator editor. The file is parsed client-side into the draft options, then
submitted through the existing JSON create/update contract; no new backend upload
surface is introduced.

## Phase 0: Research

Research decisions are recorded in [research.md](./research.md):

1. Use browser-side text reading and draft replacement rather than multipart upload.
2. Enforce shared list option limits of 10,000 options and 256 characters per option.
3. Keep import transactional at the editor level: invalid or cancelled imports do not
   alter the last saved options or the current draft.
4. Preserve historical submitted responses when the current option configuration is
   replaced.

## Phase 1: Design

The design artifacts define the imported-option model, validation rules, JSON save
contract, UI behavior, and runnable verification scenarios:

- [data-model.md](./data-model.md)
- [contracts/list-import.md](./contracts/list-import.md)
- [contracts/admin-question-contract.md](./contracts/admin-question-contract.md)
- [quickstart.md](./quickstart.md)

## Complexity Tracking

No constitution violations require justification.

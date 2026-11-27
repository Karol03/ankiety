# Implementation Plan: Numeric Field Unit and Range

**Branch**: `009-numeric-unit-range` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/009-numeric-unit-range/spec.md`, plus planning input: the range is defined as `<min,max>`; units as `[unit1, unit2]` let the participant switch unit; the switcher must not look like a control — plain text with only a drop-down indicator.

## Summary

Extend the existing `number` response format (which already has a single optional `unit`) with optional `min`, `max` (inclusive) and an optional ordered `units` list. When `units` has 2+ entries the participant sees the unit as borderless, uncoloured text with only a chevron and can switch it; the answer is then submitted as `{"value": n, "unit": u}`. Plain numeric answers remain valid for formats without a units list. Backend validates range, unit membership and format consistency; statistics group numeric aggregates by unit; admin UI gets range and units inputs.

## Technical Context

**Language/Version**: Python 3.12 (backend), TypeScript/React (frontend)

**Primary Dependencies**: FastAPI, Pydantic, sqlite3; React, Vite

**Storage**: Existing SQLite; `survey_questions.response_format` and `response_snapshots.response_value` are JSON text — **no migration needed**

**Testing**: pytest, Ruff, mypy (backend); tsc, Playwright e2e, build (frontend)

**Target Platform**: Linux server; mobile participant UI, desktop admin UI

**Project Type**: Full-stack web application

**Performance Goals**: No measurable change (validation is O(1) per answer)

**Constraints**: Backward compatible with stored formats/answers; unit switcher visually unhighlighted (no border, no distinct colour, chevron only); accessible (native `<select>` with label)

**Scale/Scope**: One format kind, ≤10 units per question

## Constitution Check

Pre-research and post-design: all pass.

- **I. Cohesive Design**: numeric rules live in `response_validation.py` and `NumberResponseFormat`; one new small `UnitSelect` component.
- **II. Explicit Contracts**: additive fields only; see [contracts](contracts/number-format.md). Legacy `unit` and plain-number answers remain valid.
- **III. Tests**: unit (format/answer validation, edge cases), integration (admin save/reopen, submission accept/reject, stats), Playwright (unit switch, range error).
- **IV. Verification**: pytest, Ruff, mypy, tsc, Playwright, build per [quickstart](quickstart.md).
- **V. Simplicity**: no migration, no unit conversion, no new tables.

## Project Structure

### Documentation

```text
specs/009-numeric-unit-range/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/number-format.md
└── tasks.md   # via /speckit-tasks
```

### Source Code

```text
backend/
├── app/schemas/survey.py                  # NumberResponseFormat: min, max, units
├── app/services/response_validation.py    # format + answer validation (range, unit)
├── app/services/statistics_service.py     # per-unit numeric aggregates
├── app/services/pdf_service.py            # show unit(s) in export
└── tests/{unit,integration}/              # new number tests
frontend/
├── src/types/api.ts                       # number format + answer types
├── src/components/survey/QuestionField.tsx# number input + UnitSelect, range hint/error
├── src/components/survey/UnitSelect.tsx   # new: borderless chevron-only select
├── src/pages/admin/AdminQuestionsPage.tsx # range + units inputs
├── src/pages/admin/AdminStatisticsPage.tsx# unit-aware stats
├── src/pages/admin/ (response views)      # format answers with unit
└── e2e/survey.spec.ts, admin.spec.ts      # scenarios
```

**Structure Decision**: Existing web-app layout (backend/ + frontend/); extend the current number format in place.

## Complexity Tracking

No violations.

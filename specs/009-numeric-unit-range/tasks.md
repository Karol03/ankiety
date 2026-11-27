---

description: "Task list for Numeric Field Unit and Range"
---

# Tasks: Numeric Field Unit and Range

**Input**: Design documents from `/specs/009-numeric-unit-range/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/number-format.md, quickstart.md

**Tests**: Included (plan.md and constitution III require unit, integration and Playwright coverage).

**Organization**: Grouped by user story. Backend work for a story precedes its frontend work.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 (configure), US2 (answer), US3 (results)

## Path Conventions

Web app: `backend/` (FastAPI, Python 3.12) and `frontend/` (React/TypeScript). No DB migration (JSON columns).

---

## Phase 1: Setup

- [X] T001 Review existing number handling in `backend/app/schemas/survey.py`, `backend/app/services/response_validation.py`, `backend/app/services/statistics_service.py`, `frontend/src/components/survey/responseFormats.ts` and confirm baseline passes: `cd backend; pytest; ruff check .; mypy app` and `cd frontend; npx tsc --noEmit`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared format model and TypeScript types used by every story

- [X] T002 Extend `NumberResponseFormat` in `backend/app/schemas/survey.py` with optional `min`, `max` (finite numbers, `max >= min`, equal allowed; error "Number minimum must not exceed maximum") and optional `units` (â‰¤10 items, each trimmed, non-blank, â‰¤64 chars, unique case-insensitively; error "Number units must be unique, non-blank, at most 64 characters, max 10"); keep legacy `unit` (trimmed, â‰¤64, blank â†’ null) and normalise it to `units[0]` when `units` is set
- [X] T003 [P] Update number format and number answer types (`{value, unit}` for multi-unit) plus statistics `units`/`by_unit` fields in `frontend/src/types/api.ts`

**Checkpoint**: Format model and types ready

---

## Phase 3: User Story 1 - Configure Unit and Range (Priority: P1) ðŸŽ¯ MVP

**Goal**: Admin can set unit(s), minimum and maximum on a numeric question; values persist and reopen.

**Independent Test**: Create a number question with units `kg`, min 30, max 250; save, reopen, values preserved; min 10 / max 5 is rejected; empty config saves as unrestricted.

### Tests for User Story 1

- [X] T004 [P] [US1] Unit tests for format validation (min>max, min==max, only min, only max, negative/decimal bounds, blank/duplicate/overlong/>10 units, `unit` normalisation, legacy format without new fields) in `backend/tests/unit/test_response_validation.py`
- [X] T005 [P] [US1] Integration test: admin create/update/get of number question with min/max/units round-trips and invalid config returns 422 in `backend/tests/integration/test_admin_contract.py`
- [X] T006 [P] [US1] Playwright scenario: configure Minimum/Maximum/Units, save, reopen, min>max error shown in `frontend/e2e/admin.spec.ts`

### Implementation for User Story 1

- [X] T007 [US1] Make `validate_format` in `backend/app/services/response_validation.py` use the extended number format so admin save rejects invalid configs and echoes normalised values
- [X] T008 [US1] Add "Minimum", "Maximum" and comma-separated "Units" inputs (either bound optional, empty = unrestricted, show validation errors, preload on edit) for number format in `frontend/src/pages/admin/AdminQuestionsPage.tsx`
- [X] T009 [US1] Update number format parsing/serialising helpers (units string â†” array, empty â†’ omitted) in `frontend/src/components/survey/responseFormats.ts`

**Checkpoint**: US1 independently functional

---

## Phase 4: User Story 2 - Answer Within Range (Priority: P1)

**Goal**: Participant sees unit beside input (switchable when 2+ units, borderless text with chevron only) and gets range errors; server enforces rules.

**Independent Test**: Question with unit `cm`, range 50â€“250: 20 â†’ error naming range and unit; 170 accepted; 50 and 250 accepted. Multi-unit: switch unit and submit `{value, unit}`.

### Tests for User Story 2

- [X] T010 [P] [US2] Unit tests for answer validation (inclusive bounds, below/above, decimal, bool/NaN/Infinity/non-numeric rejected, plain number for 0â€“1 units, object required for â‰¥2 units, unknown/missing unit rejected, messages per contract) in `backend/tests/unit/test_response_validation.py`
- [X] T011 [P] [US2] Integration test: submission accepted in range and rejected out of range / bad unit with nothing stored; legacy number question unchanged (FR-007) in `backend/tests/integration/test_survey_contract.py`
- [X] T012 [P] [US2] Playwright scenarios: unit text shown, range error, boundary accepted, unit switch to "minutes" and submit, single unit has no chevron in `frontend/e2e/survey.spec.ts`

### Implementation for User Story 2

- [X] T013 [US2] Implement number answer validation in `backend/app/services/response_validation.py` (`validate_response`): finite non-bool number, inclusive `min`/`max`, `{value, unit}` required when `units` has â‰¥2 entries with `unit âˆˆ units`, error messages exactly per `contracts/number-format.md`
- [X] T014 [P] [US2] Create `frontend/src/components/survey/UnitSelect.tsx`: single unit â†’ plain text; 2+ units â†’ native `<select>` with `appearance: none`, no border, transparent background, inherited colour/font, chevron only, `aria-label="{prompt} unit"`
- [X] T015 [US2] Update number input in `frontend/src/components/survey/QuestionField.tsx` to render `UnitSelect`, set `min`/`max` hints, show inline error "Enter a value between {min} and {max} {unit}" (open bound omitted), block submission when invalid, and emit `{value, unit}` for multi-unit (plain number otherwise)

**Checkpoint**: US1 and US2 work independently

---

## Phase 5: User Story 3 - Unit-Aware Results (Priority: P2)

**Goal**: Statistics, response views and export show values with their unit; multi-unit stats split by unit.

**Independent Test**: Submit answers to a `kg` question; statistics and response views show the unit; multi-unit question shows per-unit aggregates.

### Tests for User Story 3

- [X] T016 [P] [US3] Unit tests for per-unit numeric aggregates (`by_unit`, single-unit unchanged, config change leaves stored answers intact â€” FR-009) in `backend/tests/unit/test_statistics_service.py`
- [X] T017 [P] [US3] Integration test for statistics API output with single and multi-unit numeric questions in `backend/tests/integration/test_statistics_api.py`
- [X] T018 [P] [US3] Playwright scenario: statistics page shows unit and per-unit split in `frontend/e2e/statistics.spec.ts`

### Implementation for User Story 3

- [X] T019 [US3] Add `units` and `by_unit{count,minimum,maximum,average}` for multi-unit numeric questions (accept `{value, unit}` answers; keep `numeric`/`unit` for single/no unit) in `backend/app/services/statistics_service.py`
- [X] T020 [P] [US3] Show unit(s) for numeric values in PDF/export in `backend/app/services/pdf_service.py`
- [X] T021 [US3] Render numeric values with unit and per-unit aggregates in `frontend/src/pages/admin/AdminStatisticsPage.tsx`
- [X] T022 [P] [US3] Format numeric answers (including `{value, unit}`) with unit in response displays in `frontend/src/components/survey/responseFormats.ts` and any admin response view using it (e.g. `frontend/src/pages/admin/AdminParticipantProfilePage.tsx`)

**Checkpoint**: All stories functional

---

## Phase 6: Polish & Cross-Cutting

- [X] T023 Run full checks from `quickstart.md`: `cd backend; pytest; ruff check .; mypy app` and `cd frontend; npx tsc --noEmit; npx playwright test; npm run build`
- [X] T024 Walk through manual scenarios 1â€“6 in `specs/009-numeric-unit-range/quickstart.md` (including legacy question and config change after answers exist)

---

## Dependencies & Execution Order

- Phase 1 â†’ Phase 2 (blocks all stories) â†’ US1 and US2 (both P1) â†’ US3 (P2) â†’ Polish
- US2 backend (T013) shares `response_validation.py` with US1 (T007): do T007 before T013.
- US3 depends on the answer shape from US2 (T013) for `{value, unit}` aggregation.
- Within a story: tests (fail first) â†’ backend â†’ frontend.

### Parallel Opportunities

- T002 âˆ¥ T003 (backend vs frontend types)
- All test tasks within a story (different files) are [P]
- T014 (UnitSelect) âˆ¥ T013 (backend validation)
- T020 âˆ¥ T019/T021; T022 âˆ¥ T021

### Parallel Example: User Story 2

```text
Task: T010 unit tests in backend/tests/unit/test_response_validation.py
Task: T011 integration tests in backend/tests/integration/test_survey_contract.py
Task: T012 Playwright in frontend/e2e/survey.spec.ts
Task: T014 UnitSelect in frontend/src/components/survey/UnitSelect.tsx
```

## Implementation Strategy

### MVP First (US1 + US2)

1. Setup + Foundational
2. US1 (configuration persisted) then US2 (participant sees unit, validated) â€” both P1; stop and validate with the quickstart scenarios 1â€“4
3. Add US3 (results) and Polish

### Incremental Delivery

Each story is shippable: US1 stores config, US2 enforces it, US3 reports it.

## Notes

- No migration; formats and answers stay in existing JSON columns.
- No unit conversion; bounds apply to the number in the selected unit.
- Stored answers are never rewritten when config changes.

## Phase 7: Convergence

- [X] T025 Add integration test for admin create/update/get of a number question with min/max/units round-trip and 422 on min>max or invalid units in `backend/tests/integration/test_admin_contract.py` per US1/AC1, US1/AC2, FR-008 (missing)
- [X] T026 Add integration test for submission accepted in range/at bounds and rejected out of range or with bad unit (nothing stored), plus legacy number question unchanged in `backend/tests/integration/test_survey_contract.py` per FR-005, FR-007, SC-002 (missing)
- [X] T027 Add integration test for statistics API output with single-unit and multi-unit numeric questions in `backend/tests/integration/test_statistics_api.py` per FR-010 (missing)
- [X] T028 Add Playwright scenario for configuring Minimum/Maximum/Units, saving, reopening and min>max error in `frontend/e2e/admin.spec.ts` per US1/AC1, US1/AC2 (missing)
- [X] T029 Add Playwright scenarios for unit text display, range error, boundary acceptance, unit switch submission and single-unit no chevron in `frontend/e2e/survey.spec.ts` per US2/AC1-AC3 (missing)
- [X] T030 Add Playwright scenario for unit and per-unit split on the statistics page in `frontend/e2e/statistics.spec.ts` per US3/AC1 (missing)
- [X] T031 Add statistics-service unit test that changing unit/range leaves stored answers and aggregates intact in `backend/tests/unit/test_statistics_service.py` per FR-009 (partial)
- [X] T032 Run quickstart manual scenarios 1-6 and tick off T024 evidence per SC-001, SC-004 (missing)
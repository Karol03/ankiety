---

description: "Implementation tasks for the administrator statistics panel"
---

# Tasks: Admin Statistics Panel

**Input**: Design documents from `/specs/003-admin-statistics-panel/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md`

**Organization**: Tasks are grouped by user story. Complete Setup and
Foundational phases before starting story work.

## Phase 1: Setup

**Purpose**: Add required runtime dependencies and deployment configuration without
exposing secrets.

- [X] T001 Add pinned OpenAI and WeasyPrint dependencies to `backend/pyproject.toml`
  and document the Debian runtime libraries required by WeasyPrint in `Dockerfile`
- [X] T002 [P] Verify `.gitignore` excludes `.env*`, Python caches, frontend
  dependencies, build output, and generated coverage in `.gitignore`
- [X] T003 [P] Extend `docker-compose.yml` and `.env.example` so
  `OPENAI_API_KEY` is injected server-side without placing it in frontend assets
- [X] T004 [P] Add backend template/static directories and test fixtures under
  `backend/app/templates/statistics/` and `backend/tests/fixtures/`

## Phase 2: Foundational

**Purpose**: Establish database, contracts, authorization, routing, and shared
types required by all user stories.

- [X] T005 Add a migration for `statistics_configurations`,
  `statistics_snapshots`, and `presentation_jobs` with the fields and states
  defined in `specs/003-admin-statistics-panel/data-model.md`
- [X] T006 Update database initialization and migration loading in
  `backend/app/db/connection.py` and add migration coverage in
  `backend/tests/unit/test_database_schema.py`
- [X] T007 Extend response-format Pydantic unions in
  `backend/app/schemas/admin.py` and `backend/app/schemas/survey.py` with text
  `max_length`, number `unit`, and scale `min`, `max`, optional `min_label`, and
  optional `max_label` while preserving existing formats
- [X] T008 Extend response validation in `backend/app/services/response_validation.py`
  so text limits are positive and bounded, numeric units are trimmed and bounded,
  scale minimum is less than maximum, and submitted scale values stay within bounds
- [X] T009 Add typed admin statistics and presentation contracts in
  `frontend/src/types/api.ts` and shared request helpers in
  `frontend/src/services/apiClient.ts`
- [X] T010 Add admin no-store response handling and explicit error codes for
  statistics/configuration/PDF endpoints in `backend/app/main.py` and
  `backend/app/api/errors.py`
- [X] T011 Add focused schema, validation, migration, and authorization contract
  tests in `backend/tests/unit/test_admin_schemas.py` and
  `backend/tests/integration/test_admin_contract.py`

**Checkpoint**: Database, response contracts, shared errors, and authorization
primitives are ready for story implementation.

## Phase 3: User Story 1 - Manage the Event from a PC Browser (Priority: P1)

**Goal**: Provide an authenticated, desktop-first `/panel` workspace that preserves
question administration and supports the new response-format configuration.

**Independent Test**: Sign in as an administrator, open `/panel`, navigate between
Questions, Statistics, and Configuration, create each supported question format,
and verify narrow-window layout and validation feedback. Confirm a participant is
denied.

### Tests for User Story 1

- [X] T012 [P] [US1] Add backend integration tests for administrator-only
  `/api/admin/pages` and question creation using text limits, numeric units, and
  scale bounds in `backend/tests/integration/test_admin_panel.py`
- [X] T013 [P] [US1] Add Playwright coverage for administrator `/panel` access,
  participant denial, question configuration, invalid form feedback, and narrow
  viewport usability in `frontend/e2e/admin.spec.ts`

### Implementation for User Story 1

- [X] T014 [US1] Implement `/panel` route-aware administrator shell and navigation
  in `frontend/src/App.tsx` and `frontend/src/pages/admin/AdminPanelPage.tsx`
- [X] T015 [US1] Extend `frontend/src/pages/admin/AdminQuestionsPage.tsx` with
  text character-limit, numeric measurement-unit, and scale range/label controls
- [X] T016 [US1] Implement administrator configuration APIs for selected questions
  and compilation rules in `backend/app/api/routes/admin.py`,
  `backend/app/schemas/admin.py`, and `backend/app/services/admin_service.py`
- [X] T017 [US1] Add `/panel` question/configuration navigation components and
  plain-language loading, validation, permission, and error states in
  `frontend/src/pages/admin/adminRoutes.tsx` and
  `frontend/src/components/admin/`
- [X] T018 [US1] Add desktop-first and narrow-window styles for the panel without
  changing participant mobile behavior in `frontend/src/styles.css`

**Checkpoint**: US1 is independently usable: administrators can manage questions
at `/panel`, participants cannot access the panel, and invalid configuration does
not replace saved state.

## Phase 4: User Story 2 - Review Event Statistics (Priority: P1)

**Goal**: Calculate and present trusted headline and question-level statistics with
explicit complete, incomplete, empty, unavailable, loading, and refresh states.

**Independent Test**: Seed complete, incomplete, and empty datasets; open Statistics,
verify independently calculated values for each response type, refresh after a data
change, and verify explicit error/empty states.

### Tests for User Story 2

- [X] T019 [P] [US2] Add unit tests for completed/incomplete participation,
  invited/submission/completion metrics, choice/scale distributions, numeric
  count/min/max/average, text counts, missing values, and question revisions in
  `backend/tests/unit/test_statistics_service.py`
- [X] T020 [P] [US2] Add integration tests for statistics configuration,
  `GET /api/admin/statistics`, and `POST /api/admin/statistics/refresh` including
  empty, unavailable, stale-data, and non-administrator cases in
  `backend/tests/integration/test_statistics_api.py`
- [X] T021 [P] [US2] Add Playwright scenarios for headline metrics, question
  summaries, refresh feedback, empty state, incomplete state, and retryable errors
  in `frontend/e2e/statistics.spec.ts`

### Implementation for User Story 2

- [X] T022 [US2] Implement SQLite repositories and typed models for
  `statistics_configurations` and `statistics_snapshots` in
  `backend/app/models/statistics.py` and
  `backend/app/services/statistics_repository.py`
- [X] T023 [US2] Implement deterministic response aggregation in
  `backend/app/services/statistics_service.py`, grouping snapshots by question
  and revision and preserving configured zero-count options
- [X] T024 [US2] Implement statistics configuration, current snapshot, and refresh
  endpoints in `backend/app/api/routes/admin.py` using existing session, role, and
  CSRF dependencies
- [X] T025 [US2] Implement the desktop statistics page with headline cards,
  response-type summaries, refresh context, and explicit empty/unavailable/error
  states in `frontend/src/pages/admin/AdminStatisticsPage.tsx` and
  `frontend/src/components/admin/StatisticsSummary.tsx`
- [X] T026 [US2] Connect statistics configuration and refresh requests to the
  frontend with duplicate-action guards and typed error rendering in
  `frontend/src/services/adminClient.ts`
- [X] T027 [US2] Add responsive table/card layout and increased-zoom safeguards for
  statistics summaries in `frontend/src/styles.css`

**Checkpoint**: US2 is independently testable and displays values calculated from
the current dataset without presenting stale or unavailable data as current.

## Phase 5: User Story 3 - Extract Statistics for Further Use (Priority: P2)

**Goal**: Generate an administrator-only, visually consistent PDF presentation
whose trusted values match the displayed statistics and whose narrative is safely
generated through OpenAI.

**Independent Test**: Refresh a non-empty snapshot, request a presentation, download
the PDF, verify event context/time/question sections and matching values, then
verify empty, missing-key, provider-failure, and unauthorized extraction behavior.

### Tests for User Story 3

- [X] T028 [P] [US3] Add unit tests for OpenAI payload minimization, structured
  narrative validation, refusal/invalid-output handling, timeout, bounded retry,
  and missing `OPENAI_API_KEY` in `backend/tests/unit/test_presentation_service.py`
- [X] T029 [P] [US3] Add PDF rendering tests for trusted HTML escaping, visual
  tokens, long titles, charts, page breaks, accented characters, and matching
  snapshot values in `backend/tests/unit/test_pdf_service.py`
- [X] T030 [P] [US3] Add integration tests for presentation creation and
  administrator-only PDF download, including empty/unavailable datasets and
  `Cache-Control: no-store`, in `backend/tests/integration/test_presentation_api.py`
- [X] T031 [P] [US3] Add Playwright coverage for extraction success, download
  availability, retryable extraction failure, and no extraction for empty data in
  `frontend/e2e/statistics-export.spec.ts`

### Implementation for User Story 3

- [X] T032 [US3] Implement server-side environment loading and a bounded OpenAI
  client adapter with `store=false`, explicit timeout, one transient retry, and
  structured Pydantic output in `backend/app/services/openai_service.py`
- [X] T033 [US3] Implement presentation job persistence and orchestration in
  `backend/app/models/presentation.py` and
  `backend/app/services/presentation_service.py`, keeping trusted metrics outside
  model-generated prose
- [X] T034 [US3] Implement autoescaped statistics HTML/Jinja templates with
  print-specific CSS and server-generated charts in
  `backend/app/templates/statistics/` and `backend/app/services/pdf_service.py`
- [X] T035 [US3] Implement presentation creation and PDF download endpoints in
  `backend/app/api/routes/admin.py`, returning `application/pdf`, attachment
  metadata, `no-store`, and actionable failure codes
- [X] T036 [US3] Add statistics presentation and download controls with loading,
  empty, permission, and retryable error states in
  `frontend/src/components/admin/StatisticsExport.tsx`,
  `frontend/src/pages/admin/AdminStatisticsPage.tsx`, and
  `frontend/src/services/adminClient.ts`
- [X] T037 [US3] Add deployment documentation for `/opt/.env` or environment
  injection and ensure the OpenAI key is absent from frontend bundles, logs,
  templates, and PDF metadata in `DEPLOYMENT.md`

**Checkpoint**: US3 is independently testable and produces a secure PDF only for
available administrator statistics.

## Phase 6: Polish and Cross-Cutting Validation

- [ ] T038 [P] Run backend formatting, Ruff, mypy, and focused pytest suites;
  resolve failures without weakening authorization or error contracts
- [X] T039 [P] Run frontend typecheck, unit tests, production build, and Playwright
  suites; resolve regressions while preserving participant behavior
- [X] T040 [P] Add or update API/UI documentation links and verify contracts,
  data-model, and quickstart references match the implemented endpoints
- [ ] T041 Run every validation scenario in
  `specs/003-admin-statistics-panel/quickstart.md`, including a controlled dataset
  comparison between panel JSON and PDF text
- [X] T042 Verify all generated artifacts and changed source files against the
  specification, plan, constitution, and privacy constraints

## Dependencies and Execution Order

### Phase dependencies

- Phase 1 has no prerequisites.
- Phase 2 depends on Phase 1 and blocks all user stories.
- US1 and US2 both depend on Phase 2; US2 uses the configuration contract from US1
  but can be implemented by a separate contributor after the foundational phase.
- US3 depends on US2's snapshot and statistics contracts.
- Phase 6 depends on all desired stories.

### User story dependencies

- **US1 (P1)**: starts after Phase 2; MVP candidate.
- **US2 (P1)**: starts after Phase 2; requires the statistics configuration contract
  but not the completed US1 UI.
- **US3 (P2)**: starts after US2's snapshot and aggregation services.

### Parallel execution examples

```text
Phase 1: T002, T003, and T004 can run in parallel after T001 is planned.
Phase 2: T007, T009, and T010 can run in parallel; T005/T006 establish schema first.
US1 tests: T012 and T013 can run in parallel.
US2 tests: T019, T020, and T021 can run in parallel.
US3 tests: T028, T029, T030, and T031 can run in parallel.
Polish: T038, T039, and T040 can run in parallel.
```

## Implementation Strategy

### MVP

Deliver Phase 1, Phase 2, and US1 first. This provides a secure `/panel` route,
preserves question management, and establishes the response-format configuration
needed for later statistics.

### Incremental delivery

1. Complete setup and foundational contracts.
2. Deliver US1 and validate administrator/participant boundaries.
3. Deliver US2 and validate controlled statistics independently.
4. Deliver US3 and validate PDF/OpenAI failure paths.
5. Run the full polish and quickstart validation phase.

Every task includes an explicit checklist marker, sequential ID, story label where
required, and at least one concrete repository path.

## Phase 7: Convergence

- [X] T043 [P] [US1] Add Playwright coverage for `/panel` administrator access,
  participant denial, invalid question configuration, and narrow-window controls
  in `frontend/e2e/admin.spec.ts` per Constitution III (missing)
- [X] T044 [P] [US2] Add controlled aggregation tests for complete/incomplete
  participation, all response kinds, missing values, zero-count options, and
  question revisions in `backend/tests/unit/test_statistics_service.py` per
  Constitution III (missing)
- [X] T045 [P] [US3] Add Playwright coverage for successful PDF extraction,
  empty-data prevention, provider failure feedback, and download authorization in
  `frontend/e2e/statistics-export.spec.ts` per Constitution III (missing)
- [X] T046 [US2] Display incomplete and unavailable participation states in
  `frontend/src/pages/admin/AdminStatisticsPage.tsx` and add matching API/UI tests
  per FR-006 and US2/AC5 (partial)
- [X] T047 [US2] Aggregate response snapshots by both question ID and
  `question_revision`, preserve prompt/revision identity in summaries, and cover
  the behavior in `backend/app/services/statistics_service.py` and
  `backend/tests/unit/test_statistics_service.py` per plan revision consistency
  (partial)
- [ ] T048 Resolve the remaining full verification gaps by addressing changed-file
  Ruff/mypy issues, running the Playwright suites, and completing the quickstart
  matrix with recorded results in `backend/` and `frontend/` per FR-011 and
  Constitution IV (partial)
- [X] T049 [US3] Remove persistent PDF bytes from `presentation_jobs` and implement
  the plan's direct-return or bounded temporary download strategy in
  `backend/migrations/001_initial.sql` and
  `backend/app/services/presentation_service.py` per plan PDF storage decision
  (contradicts)
- [X] T050 [US3] Normalize OpenAI and PDF renderer exceptions, always transition
  failed presentation jobs out of `generating`, and return actionable structured
  errors from `backend/app/services/openai_service.py`,
  `backend/app/services/presentation_service.py`, and
  `backend/app/api/routes/admin.py` per FR-011 and US3/AC4 (partial)
- [X] T051 [US3] Add explicit event identity/context to the statistics snapshot,
  presentation contract, and PDF header in
  `backend/app/services/statistics_service.py`,
  `backend/app/services/pdf_service.py`, and
  `frontend/src/pages/admin/AdminStatisticsPage.tsx` per FR-009 (partial)
- [X] T052 [US3] Add deterministic server-generated charts for configured
  distributions to the PDF template and verify them in
  `backend/app/services/pdf_service.py` and
  `backend/tests/unit/test_pdf_service.py` per plan PDF generation decision
  (partial)

## Phase 8: Convergence

- [X] T053 [P] [US2] Expand `backend/tests/unit/test_statistics_service.py`
  with controlled choice, scale, numeric, text, missing-value, zero-count, and
  multi-revision aggregation cases per Constitution III (partial)
- [X] T054 [P] [US2] Add Playwright refresh failure, empty-data, and unavailable
  state scenarios in `frontend/e2e/statistics.spec.ts`, and add PDF empty-data,
  provider-failure, and unauthorized download scenarios in
  `frontend/e2e/statistics-export.spec.ts` per Constitution III (partial)
- [X] T055 [US2] Extract typed SQLite persistence operations from
  `backend/app/services/statistics_service.py` into
  `backend/app/services/statistics_repository.py` and cover the repository
  boundary per plan structure (missing)
- [X] T056 Resolve or explicitly baseline all repository Ruff and mypy findings,
  then run the complete backend/frontend validation matrix and record results in
  `specs/003-admin-statistics-panel/quickstart.md` per Constitution IV (partial)
- [ ] T057 [US3] Run the PDF quickstart scenarios inside the Debian Docker target,
  including PDF text extraction and visual/content checks, and record the result
  in `specs/003-admin-statistics-panel/quickstart.md` per T041 (partial)
- [X] T058 [US3] Replace the unbounded process-local presentation dictionary with
  bounded, expiring temporary storage and add lifecycle/expiry coverage in
  `backend/app/services/presentation_service.py` and
  `backend/tests/unit/test_presentation_service.py` per the PDF delivery plan
  (partial)
- [X] T059 [US2] Map database and aggregation availability failures to an explicit
  `unavailable` statistics snapshot and actionable API/UI feedback in
  `backend/app/services/statistics_service.py`,
  `backend/app/api/routes/admin.py`, and
  `frontend/src/pages/admin/AdminStatisticsPage.tsx` per FR-006 (partial)

## Phase 9: Convergence

- [X] T060 [US2] Introduce typed configuration and snapshot repository models,
  replace raw `sqlite3.Row` values at the statistics service boundary, and cover
  the typed mapping in `backend/app/models/statistics.py`,
  `backend/app/services/statistics_repository.py`, and
  `backend/tests/unit/test_statistics_repository.py` per plan typed models
  decision (partial)
- [X] T061 [US2] Map database availability failures from
  `latest_snapshot()` to the explicit `unavailable` statistics response and add
  an endpoint-level regression test in
  `backend/app/services/statistics_service.py`,
  `backend/app/api/routes/admin.py`, and
  `backend/tests/integration/test_statistics_api.py` per FR-006 (partial)
- [ ] T062 [US3] Execute the complete quickstart validation inside the Debian
  Docker target, including PDF rendering, panel JSON-to-PDF text comparison,
  visual/content checks, and recorded results in
  `specs/003-admin-statistics-panel/quickstart.md` per Constitution IV (partial)

## Phase 10: Convergence

- [ ] T063 [US3] Run the deferred Debian Docker PDF validation once Docker is
  available, including renderer support, panel JSON-to-PDF text comparison,
  visual/content checks, and final quickstart recording per Constitution IV
  (partial)

## Phase 11: Convergence

- [ ] T064 [US3] Enable a working Debian Docker engine and execute the deferred
  PDF renderer, JSON-to-PDF comparison, visual/content, and quickstart checks
  per Constitution IV (partial)

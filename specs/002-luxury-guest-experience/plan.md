# Implementation Plan: Luxury Guest Experience Redesign

**Branch**: `002-luxury-guest-experience` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-luxury-guest-experience/spec.md`

## Summary

Redesign the existing guest-facing React experience so authentication, survey participation, loading/error states, and completion feel like one refined private invitation. The implementation will establish a small shared visual language in the existing frontend CSS and shell/components: warm ivory surfaces, forest-green actions and headings, brass details, charcoal text, warm-stone borders, a restrained sans-serif hierarchy with occasional italic serif emphasis, single-column layouts, and consistent editorial labels. Existing API calls, survey behavior, authentication behavior, and the participant mobile-only rule remain unchanged.

## Technical Context

**Language/Version**: TypeScript 5.7, React 18.3, CSS

**Primary Dependencies**: Vite 6, React DOM 18, existing project components; no new runtime dependency planned

**Storage**: Existing backend persistence and API; no storage or data-model change

**Testing**: Vitest 2 unit tests, Playwright 1.49 end-to-end tests, TypeScript `tsc --noEmit`, Vite production build

**Target Platform**: Modern desktop and mobile browsers; participant flow retains the existing mobile-only viewport rule

**Project Type**: Web application with `frontend/` React client and `backend/` FastAPI service

**Performance Goals**: Preserve current interaction responsiveness; visual styling must not add a blocking asset or network dependency

**Constraints**: Use the specified palette; keep content serious even when copy is absurd; maintain readable contrast, visible keyboard focus, responsive single-column layout, and existing guest capabilities

**Scale/Scope**: Guest-facing shell, authentication pages, participant survey page, question fields, status states, and shared styling; no new routes, API endpoints, persistence, or organizer workflows

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Evaluation |
|-----------|------------|
| I. Clear, Cohesive Design | Pass. Shared presentation tokens and focused components will centralize the visual contract rather than duplicate styles. |
| II. Explicit Contracts and Safe Changes | Pass. Existing API and interaction contracts remain unchanged; UI states and accessibility expectations are documented in `contracts/ui.md`. |
| III. Automated Tests for Behavior | Pass. Existing E2E flows will be preserved and focused visual/interaction assertions will cover the new observable behavior. |
| IV. Verification Before Delivery | Pass. The quickstart lists typecheck, unit, build, and E2E validation commands. |
| V. Maintainable Simplicity | Pass. The plan uses existing React/CSS structure and avoids adding a component or font dependency without need. |

**Gate status**: PASS

## Project Structure

### Documentation (this feature)

```text
specs/002-luxury-guest-experience/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui.md
└── tasks.md              # Created by /speckit-tasks
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── App.tsx
│   ├── styles.css
│   ├── components/
│   │   ├── AppShell.tsx
│   │   ├── MobileOnlyGuard.tsx
│   │   └── survey/
│   │       ├── QuestionField.tsx
│   │       └── SurveyStatus.tsx
│   └── pages/
│       ├── auth/
│       │   ├── LoginPage.tsx
│       │   └── RegisterPage.tsx
│       └── survey/
│           └── SurveyPage.tsx
├── e2e/
│   └── survey.spec.ts
└── package.json
```

**Structure Decision**: This is a frontend-only presentation change within the existing React application. Shared palette, typography, spacing, focus, and control rules belong in `frontend/src/styles.css`; shell-level identity belongs in `AppShell`; page-specific hierarchy belongs in the existing auth and survey components. The backend and generated API types are not changed.

## Complexity Tracking

No constitution violations require justification.


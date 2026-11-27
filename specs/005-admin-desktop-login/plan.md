# Implementation Plan: Desktop Administrator Login

**Branch**: `005-admin-desktop-login` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-admin-desktop-login/spec.md`

## Summary

Allow an administrator to reach the existing `/panel` sign-in flow from a PC
without being blocked by the participant mobile-device guard. The change is
limited to the unauthenticated route boundary: `/panel` renders the existing
authentication UI without the guard, while the ordinary participant entry path
and authenticated participant survey remain mobile-constrained. Existing
role-based routing and backend authorization continue to determine whether the
authenticated account can use the administration panel.

## Technical Context

**Language/Version**: TypeScript 5.7, React 18, Python 3.12

**Primary Dependencies**: React/Vite frontend, existing MobileOnlyGuard,
session authentication client, FastAPI backend

**Storage**: N/A; reuse existing authentication/session storage

**Testing**: Vitest, React Testing Library, Playwright, TypeScript check,
production build

**Target Platform**: Desktop and mobile web browsers

**Project Type**: React frontend with FastAPI web service

**Performance Goals**: Preserve current authentication and route-rendering
latency; add no network round trips or persistent data operations

**Constraints**: Do not globally disable MobileOnlyGuard; preserve participant
desktop guidance, role-based panel access, CSRF/session behavior, and existing
authentication error handling

**Scale/Scope**: One route-aware authentication branch, existing login and
registration components, and focused frontend regression coverage

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Result |
|-----------|------|--------|
| I. Clear, Cohesive Design | Keep the route decision in the existing application boundary; do not add a new authentication abstraction without need. | PASS |
| II. Explicit Contracts and Safe Changes | Document the route behavior and preserve existing role/session contracts. | PASS |
| III. Automated Tests for Behavior | Add focused desktop administrator and participant device-boundary coverage. | PASS |
| IV. Verification Before Delivery | Run frontend tests, typecheck, build, and browser coverage. | PASS |
| V. Maintainable Simplicity | Make one narrowly scoped route-aware guard decision and reuse existing components. | PASS |

No constitution violations or complexity exceptions are required.

## Project Structure

### Documentation (this feature)

```text
specs/005-admin-desktop-login/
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
backend/
├── app/
│   ├── api/
│   ├── services/
│   └── ...
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── ...
├── tests/
└── e2e/
```

**Structure Decision**: This is an existing two-part web application. The
feature is frontend-only because account roles, sessions, and administrator
authorization already work independently of viewport. The primary touch point
is `frontend/src/App.tsx`; the existing guard, login, admin panel, and browser
test areas remain the supporting surfaces.

## Complexity Tracking

No constitution violations or additional complexity require justification.

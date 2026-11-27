# Research: Desktop Administrator Login

## Decision 1: Make the unauthenticated `/panel` branch route-aware

- **Decision**: Render the existing login/register flow without
  `MobileOnlyGuard` when the current pathname is `/panel` and no account is
  authenticated. Keep the existing guard around the ordinary unauthenticated
  participant entry path.
- **Rationale**: The current application wraps the unauthenticated login page
  in `MobileOnlyGuard`, which replaces the form on desktop. `/panel` is already
  the administrator entry point, so a route-aware boundary fixes the requested
  behavior without changing authentication contracts or adding a new screen.
- **Alternatives considered**:
  - Remove `MobileOnlyGuard` globally: rejected because it would expose the
    participant authentication and survey flow on desktop.
  - Add a separate administrator login page: rejected because the existing
    role-neutral login page already handles credentials and errors.

## Decision 2: Preserve role-based authorization after authentication

- **Decision**: Continue using the authenticated account role to choose
  `AdminPanelPage` versus the participant survey. Do not infer administrator
  access from the URL or device type.
- **Rationale**: Existing frontend routing and backend dependencies already
  prevent non-administrators from using administrator controls. Reusing these
  boundaries avoids an authorization regression.
- **Alternatives considered**:
  - Treat every `/panel` visitor as an administrator: rejected because the
    route is an entry point, not proof of role.
  - Add backend changes: rejected because backend role checks already satisfy
    the access boundary.

## Decision 3: Leave registration behavior unchanged

- **Decision**: Keep the existing registration action on the shared login page.
  A participant account created through the desktop `/panel` entry path remains
  subject to the authenticated participant mobile guard.
- **Rationale**: The requested behavior concerns administrator sign-in, while
  participant access restrictions apply after authentication. Changing
  registration would expand scope and require a new product decision.
- **Alternatives considered**:
  - Hide registration on `/panel`: possible, but not required by the
    specification and would create a route-specific authentication UI variant.
  - Make all registration desktop-accessible: rejected because it would broaden
    participant-facing behavior beyond the request.

## Decision 4: Validate at the browser boundary

- **Decision**: Add Playwright coverage for desktop `/panel` login success and
  failure, plus participant desktop blocking and mobile access regression.
- **Rationale**: The defect is caused by viewport-aware rendering and route
  selection, so browser scenarios verify the observable contract. Existing unit,
  typecheck, build, and backend checks remain the delivery gates.
- **Alternatives considered**:
  - Only unit-test the boolean route condition: rejected because it would not
    prove the form, redirect, and device guidance behave correctly together.

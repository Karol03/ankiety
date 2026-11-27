# Data Model: Desktop Administrator Login

This feature introduces no new persisted entities or fields. It changes how
existing authentication state is presented based on route and account role.

## Existing Runtime Concepts

### Authentication State

- **Unauthenticated**: No account is available; the application chooses the
  authentication entry behavior from the current route.
- **Authenticated administrator**: The existing account role identifies an
  administrator and permits the administration panel.
- **Authenticated participant**: The existing account role identifies a
  participant and keeps the survey behind the mobile-device guard.

### Device Access Context

- **Route**: The current browser path, especially `/panel` versus the ordinary
  participant entry path.
- **Viewport**: The existing mobile/desktop threshold used by
  `MobileOnlyGuard`.
- **Role**: The authenticated account role used after login; it is never
  replaced by route or viewport.

## State Transitions

1. Unauthenticated visitor opens `/panel` on desktop → existing login/register
   flow is shown without a mobile-only block.
2. Unauthenticated visitor submits valid administrator credentials → existing
   administrator session is established and `/panel` renders the admin panel.
3. Unauthenticated visitor submits invalid credentials → existing error state
   remains visible and the form can be retried.
4. Unauthenticated participant entry on desktop → existing mobile guidance is
   shown.
5. Authenticated participant opens the survey on desktop → existing mobile
   guidance remains shown.
6. Authenticated participant opens the survey on mobile → existing survey flow
   remains available.

## Validation Rules

- Role must come from the existing authenticated account/session response.
- A route or viewport must not grant administrator permissions.
- The participant mobile threshold and guidance behavior remain unchanged.
- No new database migration, API field, or session field is required.

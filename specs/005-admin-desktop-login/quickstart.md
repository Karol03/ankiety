# Quickstart: Desktop Administrator Login

## Prerequisites

- Node.js and npm installed.
- Frontend dependencies installed in `frontend/`.
- Test fixtures or local credentials for an administrator and a participant.
- A desktop browser context and a mobile viewport context for browser tests.

## Automated Validation

From `frontend/`:

```powershell
npm test
npm run typecheck
npm run build
npm run e2e
```

Expected outcomes:

- Unit tests pass without changing existing authentication behavior.
- TypeScript validation and the production build pass.
- Browser tests prove desktop administrator login success and failure.
- Browser tests prove unauthenticated participant entry and authenticated
  participant survey access retain their existing mobile boundary.

## Manual Scenarios

1. Open `/panel` in a desktop browser while signed out.
   - The login form is visible; no mobile-device prompt replaces it.
2. Submit valid administrator credentials.
   - The administrator panel opens and controls are available.
3. Submit invalid credentials.
   - An actionable error appears and the form remains usable.
4. Open the ordinary participant entry path on desktop.
   - Existing mobile guidance remains visible.
5. Use a participant session on a supported mobile viewport.
   - The existing survey flow remains usable.
6. Confirm a participant session cannot access administrator controls.

See [contracts/ui.md](contracts/ui.md) for the observable route and role
contract.

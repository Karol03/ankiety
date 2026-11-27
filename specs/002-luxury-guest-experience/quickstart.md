# Quickstart: Luxury Guest Experience Redesign

## Prerequisites

- Node.js and npm installed.
- Frontend dependencies installed in `frontend/`.
- The existing backend available when running the full authenticated flow.

## Install and run

From `frontend/`:

```powershell
npm install
npm run dev
```

Open the local Vite URL in a desktop and narrow browser viewport.

## Automated validation

From `frontend/`:

```powershell
npm run typecheck
npm run test
npm run build
npm run e2e
```

Expected outcomes:

1. Type checking completes without errors.
2. Unit tests pass.
3. The production build completes.
4. Existing Playwright flows still reach sign-in, required-field validation, survey submission, completion, and the desktop viewport explanation.

## Manual acceptance walkthrough

1. Open the unauthenticated view on a narrow viewport and verify the invitation identity, large heading, readable form, and clear primary action.
2. Use keyboard-only navigation and verify a visible focus indicator and logical order through the form and secondary action.
3. Trigger invalid or incomplete submission and verify that the feedback is plain-language, visible, and stylistically consistent.
4. Authenticate with the existing test flow and inspect the active survey page, question controls, progress context, loading state, and completion state.
5. Resize to a desktop viewport and verify that the existing participant restriction remains understandable and receives the same refined treatment.
6. Test long labels and unusual copy; verify wrapping, no horizontal scrolling, and a serious visual presentation.

The state and entity expectations are defined in [data-model.md](data-model.md), and observable UI boundaries are defined in [contracts/ui.md](contracts/ui.md).

## Validation notes

- Type checking, unit tests, production build, focused E2E tests, and the complete E2E suite pass after the redesign.
- The quantitative usability and stakeholder-perception criteria require real guest observation and stakeholder review; automated browser checks verify the available functional and accessibility-oriented states but do not replace that review.
- No backend, API, persistence, font, or runtime dependency changes were required.

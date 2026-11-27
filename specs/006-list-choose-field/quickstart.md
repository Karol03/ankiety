# List-Choose Validation Quickstart

## Prerequisites

- Python dependencies installed for the backend.
- Node dependencies installed in `frontend`.
- Test database/configuration available through the repository's normal test setup.

## Automated validation

From `backend`, run the focused backend tests for response-format validation,
submission, and statistics. From `frontend`, run the focused unit tests for the
administrator question editor and survey question field, followed by the relevant
Playwright tests.

Then run the required project checks:

```powershell
cd frontend
npm test
npm run typecheck
npm run build
npx playwright test
```

Run the repository's applicable backend formatter, linter, and test commands according
to the existing project configuration.

## Required scenarios

1. Configure a `list-choose` question with at least 100 options; save and reload it.
   Verify order and labels.
2. Attempt blank and duplicate labels, including case/whitespace variants. Verify
   actionable errors and no successful save.
3. Open the participant survey, filter options through the quick-search field, select
   one option, select another, and verify only the latter is submitted.
4. Submit a required question without a selection and verify blocking validation.
5. Submit an optional question without a selection and verify it remains unanswered.
6. Navigate and select an option using keyboard controls at a supported narrow mobile
   viewport.
7. Submit a configured option and verify persistence, response display, and statistics
   distribution including zero-count configured options.
8. Run regression cases for text, number, scale, and choice questions.

See [data-model.md](data-model.md) for validation and state rules and
[contracts/ui.md](contracts/ui.md) for observable interface behavior.

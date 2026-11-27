# Bug Fix: Registration flow triggers logout logging failure

- **Slug**: registration-crash
- **Fixed**: 2026-11-27T18:09:49+01:00
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The logout endpoint now explicitly sets its successful response status to 204 before clearing the session cookie. Regression tests cover the unauthenticated 401 path and authenticated logout/session invalidation.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `backend/app/api/routes/auth.py` | modified | Explicitly assigns `HTTP_204_NO_CONTENT` on successful logout. |
| `backend/tests/integration/test_auth_contract.py` | added tests | Pins down unauthenticated error behavior and successful logout semantics. |

## Diff Highlights

```python
response.status_code = status.HTTP_204_NO_CONTENT
response.delete_cookie("survey_session")
```

## Tests Added or Updated

- `backend/tests/integration/test_auth_contract.py::test_logout_requires_authentication` — verifies a missing session returns the standard 401 JSON error.
- `backend/tests/integration/test_auth_contract.py::test_authenticated_logout_returns_no_content_and_invalidates_session` — verifies 204/no body and session invalidation.

## Local Verification

- Commands run: `python -m pytest tests/integration/test_auth_contract.py -q` from `backend` → **12 passed**.
- Manual checks: A live local Uvicorn request to unauthenticated `POST /api/auth/logout` returned 401 without the reported logging failure under FastAPI 0.135.2, Starlette 1.0.0, and Uvicorn 0.42.0.

## Deviations from Assessment

The production Uvicorn logging failure could not be reproduced with the installed dependency versions, so no dependency pin or frontend change was made. The supplied logs also did not establish a frontend caller after registration; that remains a follow-up investigation.

## Follow-ups

- Reproduce once with the deployed FastAPI, Starlette, and Uvicorn versions and capture the browser request sequence.
- If the logging failure persists in deployment, investigate the deployed framework compatibility separately from the logout contract.

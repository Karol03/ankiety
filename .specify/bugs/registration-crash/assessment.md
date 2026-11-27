# Bug Assessment: Registration flow triggers logout logging failure

- **Slug**: registration-crash
- **Created**: 2026-11-27T18:07:21+01:00
- **Source**: pasted text
- **Verdict**: likely valid, needs reproduction
- **Severity**: medium

## Report (verbatim or summarized)

The supplied production log is titled “Crash on registration complete”. The application starts normally and serves the registration/authentication pages, then records:

```text
POST /api/auth/logout HTTP/1.1
...
TypeError: %d format: a real number is required, not NoneType
...
KeyError: None
```

The same request ultimately appears as `401 Unauthorized`. No `POST /api/auth/register` request is present in the supplied excerpt, so the claimed connection to registration completion is not directly demonstrated.

## Symptom

An unauthenticated `POST /api/auth/logout` produces an ASGI exception and Uvicorn access-log failures because the response status is observed as `None`, even though the request later receives a 401 response. The expected behavior is a normal 401 JSON response without an internal server/logging exception; the registration flow should complete without this secondary failure.

## Reproduction

1. Start the FastAPI/Uvicorn application.
2. With no valid `survey_session` cookie, send `POST /api/auth/logout` with the available CSRF header or no authentication.
3. Observe the HTTP response and Uvicorn logs.

The exact browser action that initiates logout after registration is `[NEEDS CLARIFICATION: supplied logs do not include a registration POST or identify the caller of POST /api/auth/logout]`.

## Suspected Code Paths

- `backend/app/api/routes/auth.py:86-92` — logout is declared with `status_code=204`, depends on `current_session`, and returns the injected `Response`; this is the route implicated by the failing request.
- `backend/app/api/dependencies.py:8-18` — missing or invalid `survey_session` raises `HTTPException(401)`, matching the observed final response.
- `backend/app/main.py:34-39, 50` — the HTTP middleware wraps all requests and installs the custom `HTTPException` handler, so the error path is processed through custom response handling.
- `backend/app/api/errors.py:27-34` — converts 401 exceptions to a `JSONResponse`; this is a candidate interaction with the route’s 204 response metadata.
- `frontend/src/App.tsx:15-16, 34` and `frontend/src/services/authClient.ts:26-28` — the client exposes logout and invokes it only from the authenticated shell; the supplied log does not establish why an unauthenticated browser request occurs.
- `backend/pyproject.toml:7-8` — the supported dependency ranges permit current FastAPI/Uvicorn/Starlette combinations, so compatibility should be checked when reproducing the `status_code=None` behavior.

## Root Cause Hypothesis

**Confidence: medium.** The server receives an unauthenticated logout request, and the route’s declared 204 status combined with exception handling appears to leave the ASGI response status unset while the response is being logged, causing Uvicorn’s `%d` formatting error and `STATUS_LINE[None]` lookup. This is a secondary server/logging failure rather than evidence that the registration endpoint itself crashed. The exact framework-level trigger and browser caller need reproduction because the repository’s integration tests exercise authenticated logout but do not cover unauthenticated logout or live Uvicorn access logging.

## Proposed Remediation

**Preferred**: Make the logout endpoint’s response contract explicit and test both authenticated and unauthenticated requests. Return a concrete 204 response only after successful authentication, and ensure the exception path is represented by the normal 401 JSON response rather than inheriting the route’s 204 metadata. Reproduce under the project’s deployed FastAPI/Uvicorn versions to confirm whether the fix belongs in the route response declaration, middleware/exception interaction, or dependency version constraints.

Also trace the frontend flow that issues the unauthenticated logout request. If it is a stale or duplicate client action after registration, guard logout against missing session state or avoid issuing it during registration initialization; do not hide genuine authentication errors.

**Alternatives**:
- Pin a known-compatible FastAPI/Starlette/Uvicorn combination if reproduction identifies a dependency regression; this is lower-scope but leaves the ambiguous logout contract in place.
- Treat logout as idempotent and return 204 for an already-logged-out client; this avoids the exception path but changes the current authentication semantics and should only be used if that behavior is intentional.

**Files likely to change**:
- `backend/app/api/routes/auth.py`
- `backend/app/api/dependencies.py` or `backend/app/main.py`, depending on reproduction
- `frontend/src/App.tsx` or `frontend/src/services/authClient.ts`, if the caller is confirmed
- `backend/tests/integration/test_auth_contract.py`
- A live-server/logging regression test if the failure is reproducible outside `TestClient`

**Tests to add or update**:
- Assert unauthenticated `POST /api/auth/logout` returns a stable 401 JSON error without an application exception.
- Assert authenticated logout returns 204 and invalidates the session.
- Exercise the registration completion/browser initialization sequence and verify it does not issue logout without an authenticated session.
- Run the endpoint through Uvicorn or an equivalent ASGI integration path and assert no access-log formatting/`KeyError: None` failure occurs.

## Risks & Considerations

- Changing logout from 401 to an idempotent 204 would alter the API contract and could mask client authentication-state bugs.
- Framework dependency changes may affect unrelated middleware and exception behavior.
- The log indicates a request-level failure, not a confirmed process crash; severity should be raised only if the service becomes unavailable or registration data is lost.
- The client-side source currently calls logout only from `AppShell`; the origin of the observed unauthenticated request remains unresolved.

## Open Questions

- [NEEDS CLARIFICATION: What exact browser action or frontend build issued `POST /api/auth/logout` immediately after the registration page loaded?]
- [NEEDS CLARIFICATION: Did registration return a response, and if so, what status/body did `POST /api/auth/register` produce?]
- [NEEDS CLARIFICATION: Which exact FastAPI, Starlette, and Uvicorn versions were deployed?]

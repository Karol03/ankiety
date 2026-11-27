# Bug Verification: Registration flow triggers logout logging failure

- **Slug**: registration-crash
- **Tested**: 2026-11-27T18:11:42+01:00
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: partial

## Summary

The post-fix unauthenticated logout reproduction returned the expected 401 JSON response, and all backend tests passed. The reported Uvicorn `status_code=None` logging failure could not be reproduced under the locally installed framework versions, so end-to-end production verification remains incomplete.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | Local Uvicorn on `127.0.0.1:8766`; `curl.exe -sS -i -X POST http://127.0.0.1:8766/api/auth/logout` | pass | Returned `401 Unauthorized` with the standard JSON error; no reported failure was observed. |
| New / updated tests | `cd backend; python -m pytest tests/integration/test_auth_contract.py -q` | pass | 12 passed. |
| Regression suite | `cd backend; python -m pytest -q` | pass | 85 passed. |
| Lint / type-check | `cd backend; python -m ruff check app tests` | fail | 35 pre-existing repository lint findings; no separate type-check command is configured. |

## Output Excerpts

```text
HTTP/1.1 401 Unauthorized
{"code":"authentication_required","message":"Authentication required","field_errors":{}}
```

```text
12 passed, 3 warnings
85 passed, 3 warnings
```

Ruff reported existing issues across route imports, dependency declarations, schemas, and tests, including the pre-existing `Depends` warning on the logout route.

## Residual Risks

- The original production exception depends on deployed FastAPI, Starlette, and Uvicorn versions that differ from or are not fully known locally.
- The supplied logs do not identify the browser action that issued logout after registration, and no registration POST appears in the excerpt.
- The live check confirmed the HTTP response but did not prove behavior under the exact production deployment or capture a complete production-style access-log stream.

## Recommendation

Hold for staging or production-like verification with the deployed dependency versions and browser request sequence. The local fix is supported by passing targeted and full backend tests, but the original logging symptom was not reproduced end-to-end.

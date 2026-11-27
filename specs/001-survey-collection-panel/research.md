# Research: Survey Collection Panel

## Decision: Use one repository with `frontend/` and `backend/`

**Rationale**: A React/Vite frontend and FastAPI backend can be developed and
deployed as one small application. Vite proxies `/api` to FastAPI in development,
and same-origin requests in production avoid unnecessary CORS and deployment
complexity at the expected scale.

**Alternatives considered**: Separate frontend and backend deployments were rejected
because they add cross-origin configuration and operational overhead without a
demonstrated need.

## Decision: Use explicit FastAPI contracts and generated frontend types

**Rationale**: Pydantic request and response models, response filtering, and the
generated OpenAPI document provide one authoritative contract. Error responses use
explicit statuses: `401` for unauthenticated access, `403` for insufficient role,
`409` for stale/conflicting submissions, and `422` for invalid input.

**Alternatives considered**: Hand-maintained duplicate TypeScript interfaces were
rejected because they can drift from backend validation and response behavior.

## Decision: Use revocable server-side cookie sessions

**Rationale**: Random, expiring sessions stored server-side support logout and
immediate revocation. Cookies are `HttpOnly`, `Secure` in HTTPS deployments, and
`SameSite`-restricted. State-changing requests also require CSRF protection.
Passwords are hashed with Argon2id and authentication attempts are rate-limited.

**Alternatives considered**: JWTs were rejected for the initial release because
immediate revocation and logout are more complex than server-side sessions.

## Decision: Make page submission a server-enforced transactional state transition

**Rationale**: The server determines the earliest incomplete page and never trusts
browser navigation. One short transaction validates the page revision and answers,
inserts the page submission and immutable response snapshots, and commits before
reporting success. A unique participant/page constraint prevents duplicate commits.
An idempotency key makes safe retries possible after lost acknowledgements.

**Alternatives considered**: Client-only locking was rejected because browser history,
refreshes, and crafted requests can bypass it. Updating responses in place was rejected
because it conflicts with the requirement that submitted pages cannot be changed.

## Decision: Use SQLite with WAL and short write transactions

**Rationale**: SQLite is appropriate for the small data volume and single-host
deployment. Enable WAL mode, foreign keys per connection, a bounded busy timeout,
and short transactions. Use `BEGIN IMMEDIATE` for the read-check-write submission
transition, report lock exhaustion explicitly, and never blindly retry an uncertain
commit. Verify the runtime-linked SQLite version is 3.51.3 or later, or use a
documented fixed backport. Validate online backup and restore.

**Alternatives considered**: PostgreSQL was deferred because the expected workload is
small; it becomes the preferred option if write contention, multi-host deployment,
or reliability requirements exceed SQLite's operating model.

## Decision: Use layered automated verification

**Rationale**: Unit tests cover validation and progression rules, FastAPI integration
tests cover file-backed SQLite behavior and authorization, concurrency tests cover
duplicate submissions and lock handling, and Playwright tests cover mobile flows,
browser history, resume, and completion. The five-second submission target is measured
with approximately 12 concurrent users.

**Alternatives considered**: End-to-end-only testing was rejected because it is too
slow and insufficiently precise for transaction and authorization invariants.

## Resolved risks and assumptions

- Mobile-only behavior is a user-interface restriction, not a security boundary; all
  authorization and irreversible-state rules remain server-enforced.
- A question configuration change must not mutate historical response snapshots.
- Empty survey pages, administrator provisioning, identifier format, retention, and
  forgotten-password support remain bounded by the feature assumptions in `spec.md`.

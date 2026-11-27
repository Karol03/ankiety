# UI Contract: Desktop Administrator Login

## `/panel` Unauthenticated Entry

| Context | Required behavior |
|---------|-------------------|
| Desktop visitor | Show the existing login form without a mobile-device block. |
| Mobile visitor | Show the existing login form and preserve current behavior. |
| Invalid credentials | Show the existing actionable authentication error and keep the form usable. |
| Valid administrator credentials | Establish the existing administrator session and render the administration panel. |
| Valid participant credentials | Preserve participant role routing and mobile-device restrictions. |

## Participant Entry

| Context | Required behavior |
|---------|-------------------|
| Unauthenticated desktop visitor | Preserve the existing mobile-only guidance. |
| Authenticated participant on unsupported desktop viewport | Preserve the existing mobile-only guidance and do not expose survey controls. |
| Authenticated participant on supported mobile viewport | Preserve the existing survey flow. |

## Authorization Boundary

- The `/panel` path is an entry point, not an authorization grant.
- Administrator controls remain available only to an authenticated
  administrator.
- No backend API contract changes are expected.

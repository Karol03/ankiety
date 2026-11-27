# Contract: `POST /auth/register`

Requires `X-CSRF-Token` matching the `survey_auth_csrf` cookie (unchanged).

## Request

```json
{ "name": "Anna", "identifier": "anna_k", "password": "correct horse battery" }
```

All three fields are required. `identifier` is the username used for login (`POST /auth/login` is unchanged).

## Responses

| Status | `code` | `message` | When |
|--------|--------|-----------|------|
| 201 | – | – | Account created; body `{id, identifier, name, role: "participant"}` |
| 403 | `registration_closed` | existing text | Registration closed |
| 422 | `validation_error` | field details | Missing/empty field, password < 8 or > 72 chars |
| 422 | `invalid_name` | "Please enter a valid name" | Not letters only or not found in names-dataset |
| 409 | `name_exists` | "This name already exists" | Name already registered (case-insensitive) |
| 409 | `identifier_exists` | "This username is already registered" | Username taken |
| 422 | `weak_password` | "The provided password is already in use" | zxcvbn score 0–1 |

Error body follows the existing `APIError` shape. The password is never echoed in any response.

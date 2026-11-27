# Authentication and Registration Contract

## Registration name source

The application uses a locally packaged index generated from the `imie` column of
`https://github.com/denmats/imiona_polskie`. Matching is Unicode case-insensitive.
The registration `Imie` rule follows the requested exclusion behavior; rejected values
return:

```json
{
  "code": "invalid_name",
  "message": "Wpisz prawidłowe imię i nazwisko",
  "field_errors": {}
}
```

The source list is not downloaded during a request, and the full `NamesDataset` package
is not required for this validation path.

## Failed login

`POST /api/auth/login` returns HTTP 401 for invalid credentials or a login rate-limit
failure. The response code remains machine-readable and the message is exactly:

```text
Nie możemy potwierdzić twojej tożsamości (<response error code>).
```

For example, the `invalid_credentials` response uses:

```json
{
  "code": "invalid_credentials",
  "message": "Nie możemy potwierdzić twojej tożsamości (invalid_credentials).",
  "field_errors": {}
}
```

CSRF, session cookies, successful login, and rate limiting remain unchanged.

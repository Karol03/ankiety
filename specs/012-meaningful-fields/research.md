# Research: Meaningful Survey Fields

## Decision: Use a repository-owned Polish first-name index

**Decision**: Use the `imiona_polskie.csv` file from `denmats/imiona_polskie` as the
source for the registration `Imie` validation rule. Generate a compact, UTF-8,
one-name-per-line index during repository maintenance and load that index locally at
runtime. Compare the cleaned input using Unicode-aware `casefold()`; do not make a
runtime network request.

**Rationale**: The requested source is small and purpose-built, avoids the size and
startup cost of `NamesDataset`, preserves Polish diacritics, and makes production
behavior deterministic. A checked-in generated artifact also allows deployments to run
without internet access.

**Alternatives considered**:

- `names_dataset`: rejected because it is unnecessarily large for the requested Polish
  first-name scope.
- Runtime GitHub download: rejected because authentication/registration must not depend
  on network availability or a mutable remote branch.
- Manual hard-coded list: rejected because it is difficult to audit and update against
  the named source repository.

**Source evidence**: The upstream repository identifies itself as a Polish-name database
and provides `imiona_polskie.csv`, whose header is `imie`. The file contains duplicate
and blank-separated entries, so generation must trim, de-duplicate, and validate input
before writing the runtime index.

## Decision: Preserve the authentication error contract and change only visible text

**Decision**: Failed login remains HTTP 401 with the existing machine-readable error
code and empty field-error map. The response message is generated as
`Nie możemy potwierdzić twojej tożsamości (<response error code>).`, substituting the
actual response error code, such as `invalid_credentials` or
`login_rate_limited`.

**Rationale**: Existing clients and tests depend on the error envelope and code. The
requested text gives users a consistent Polish explanation while retaining a stable
diagnostic value for client behavior and support.

**Alternatives considered**:

- Replace the code with the human message: rejected because it breaks machine-readable
  client behavior.
- Return the raw English service exception: rejected because the interface is Polish.
- Use one generic code for all failures: rejected because it loses existing rate-limit
  and authentication distinctions.

## Decision: Keep validation at shared boundaries

**Decision**: Keep response-format schema validation for configuration, shared response
validation for submissions, and browser-side checks for immediate feedback. Add focused
tests at each boundary rather than trusting browser controls alone.

**Rationale**: Direct requests must receive the same result as visible controls, and the
constitution requires explicit contracts and automated behavioral coverage.

**Alternatives considered**:

- Frontend-only validation: rejected because it is bypassable.
- Database-only validation: rejected because it cannot provide actionable field-level
  feedback and would duplicate format semantics.

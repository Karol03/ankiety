# Research: Name, Username and Password Validation

## R1. Name validation with `names-dataset`

- **Decision**: Name must match `^[^\W\d_]+$` (Unicode letters only, after trimming) and be found by `NameDataset().search(name)` (first or last name entry non-null). Dataset instance is created once, lazily, and cached at module level.
- **Rationale**: `names-dataset` exposes `NameDataset().search(name)` returning `{'first_name': ..., 'last_name': ...}` (each `None` when unknown). Letters check runs first so the dataset is not queried for junk. Lookups are case-insensitive via `title()`-style normalization of the query.
- **Alternatives**: Regex only (does not confirm a real name); `first_names` lookup only (rejects surnames).
- **Risk**: Library loads a large dataset (slow first call, high memory). Mitigation: lazy load at app startup (warm-up) and a test fixture that monkeypatches the dataset with a small stub for fast unit tests.
- **Resolved assumption**: A name unknown to the dataset is rejected with a distinct message ("Please enter a valid name") — the directive only specifies the duplicate message.

## R2. Name uniqueness

- **Decision**: "This name already exists" is returned when another account has the same name, compared case-insensitively after trimming. Enforced by a unique index on `name_normalized` plus a pre-check; the `IntegrityError` race (double submit) maps to the same message.
- **Rationale**: DB constraint is the only race-safe guarantee; registration already runs in an immediate transaction.
- **Alternatives**: App-level check only (racy).

## R3. Password strength with `zxcvbn`

- **Decision**: `zxcvbn(password, user_inputs=[name, username])["score"]`; score 0 or 1 → reject with exactly "The provided password is already in use". Existing 8-character minimum is kept.
- **Rationale**: zxcvbn scores 0–4; passing user inputs penalizes passwords derived from name/username. Message text follows the directive verbatim even though it describes weakness rather than reuse; flagged for product review.
- **Alternatives**: Hash-lookup of other users' passwords (impossible with argon2 salted hashes and a privacy risk).
- **Note**: zxcvbn is O(len) but slow for very long input; cap password at 72 chars server-side (zxcvbn docs recommend truncation).

## R3a. Error ordering

Required-field/format → name letters → name in dataset → name duplicate → username duplicate → password strength. Registration-closed check stays first (existing behaviour).

## R4. Existing data and login

- **Decision**: Migration adds nullable `name` and `name_normalized` columns; the unique index is partial (`WHERE name_normalized IS NOT NULL`) so seeded/admin accounts remain valid. Login continues to use `identifier` + password unchanged.

## R5. Error contract

- **Decision**: Use the existing `APIError(status, code, message)`: 422 `invalid_name`, 409 `name_exists`, 409 `identifier_exists`, 422 `weak_password`. Frontend displays `message`.

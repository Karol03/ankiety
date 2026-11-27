# Data Model

## Participant Account (`accounts`, extended)

| Field | Type | Rules |
|-------|------|-------|
| id | TEXT PK | existing |
| identifier | TEXT UNIQUE | the **username**; trimmed + lowercased; login key (unchanged) |
| name | TEXT NULL | trimmed; letters only; found in `names-dataset`; required for new participant registrations |
| name_normalized | TEXT NULL | `casefold()` of name; partial UNIQUE index where not null |
| password_hash | TEXT | argon2; password is never stored or returned |
| role, created_at, disabled_at | existing | unchanged |

### Validation rules (registration)

1. Registration open (existing).
2. `name`, `identifier`, `password` non-empty after trimming.
3. `name` matches Unicode letters only, max 100 chars; known to `names-dataset` → else `invalid_name`.
4. `name_normalized` not already used → else `name_exists` "This name already exists".
5. `identifier` not already used → else `identifier_exists`.
6. Password length 8–72 and zxcvbn score ≥ 2 (with name and username as user inputs) → else `weak_password` "The provided password is already in use".

### Migration `002_account_name.sql`

```sql
ALTER TABLE accounts ADD COLUMN name TEXT;
ALTER TABLE accounts ADD COLUMN name_normalized TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_name_normalized
  ON accounts(name_normalized) WHERE name_normalized IS NOT NULL;
```

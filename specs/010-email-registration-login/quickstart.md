# Quickstart: Validation Guide

## Prerequisites

```powershell
cd backend
pip install -e ".[dev]"      # installs names-dataset and zxcvbn once added to pyproject.toml
```

Migration `002_account_name.sql` is applied on app start with the existing migration runner.

## Automated checks

```powershell
cd backend; ruff check .; mypy app; pytest tests/unit/test_credential_validation.py tests/integration/test_auth_contract.py
cd ../frontend; npx tsc --noEmit; npx vitest run tests/unit/authPages.test.tsx
```

## Manual scenarios (see [contract](contracts/auth-register.md))

1. Register `Anna` / `anna_k` / strong passphrase → 201.
2. Register `anna` (different case) with another username → 409 "This name already exists".
3. Register `Xq7zz` or `An3a` → 422 `invalid_name`.
4. Register a new valid name with password `password123` → 422 "The provided password is already in use".
5. Log in as `anna_k` with the passphrase → success; wrong password → generic invalid credentials.
6. Submit the form twice quickly → exactly one account.

Expected: all outcomes match the contract table.

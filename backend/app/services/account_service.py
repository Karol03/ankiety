from __future__ import annotations

import sqlite3
from datetime import UTC, datetime
from typing import Any

from app.api.errors import APIError
from app.api.messages import IDENTIFIER_EXISTS, NAME_EXISTS
from app.auth.service import hash_password, new_account_id, normalize_identifier, normalize_name
from app.db.connection import transaction
from app.services.credential_validation import (
    validate_email,
    validate_name,
    validate_password_strength,
)
from app.services.registration_service import RegistrationClosedError, get_state


def _name_exists() -> APIError:
    return APIError(409, "name_exists", NAME_EXISTS)


def _identifier_exists() -> APIError:
    return APIError(409, "identifier_exists", IDENTIFIER_EXISTS)


def create_participant(name: str, identifier: str, password: str) -> dict[str, Any]:
    account_id = new_account_id()
    try:
        with transaction(immediate=True) as db:
            if not get_state(db)["open"]:
                raise RegistrationClosedError()
            clean_name = validate_name(name)
            name_key = normalize_name(clean_name)
            username = normalize_identifier(validate_email(identifier))
            if db.execute("SELECT 1 FROM accounts WHERE name_normalized = ?", (name_key,)).fetchone():
                raise _name_exists()
            if db.execute("SELECT 1 FROM accounts WHERE identifier = ?", (username,)).fetchone():
                raise _identifier_exists()
            validate_password_strength(password, clean_name, username)
            db.execute(
                "INSERT INTO accounts (id, identifier, name, name_normalized, password_hash, role, created_at)"
                " VALUES (?, ?, ?, ?, ?, 'participant', ?)",
                (
                    account_id,
                    username,
                    clean_name,
                    name_key,
                    hash_password(password),
                    datetime.now(UTC).isoformat(),
                ),
            )
    except sqlite3.IntegrityError as exc:
        if "name_normalized" in str(exc):
            raise _name_exists() from exc
        raise _identifier_exists() from exc
    return {"id": account_id, "identifier": username, "name": clean_name, "role": "participant"}

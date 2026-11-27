from __future__ import annotations

import sqlite3
from datetime import datetime, timezone

from app.auth.service import hash_password, new_account_id, normalize_identifier
from app.db.connection import transaction
from app.services.registration_service import RegistrationClosedError, get_state


def create_participant(identifier: str, password: str) -> dict:
    normalized = normalize_identifier(identifier)
    if not normalized or len(password) < 8:
        raise ValueError("Identifier and a password of at least 8 characters are required")
    account_id = new_account_id()
    try:
        with transaction(immediate=True) as db:
            if not get_state(db)["open"]:
                raise RegistrationClosedError()
            db.execute(
                "INSERT INTO accounts (id, identifier, password_hash, role, created_at) VALUES (?, ?, ?, 'participant', ?)",
                (account_id, normalized, hash_password(password), datetime.now(timezone.utc).isoformat()),
            )
    except sqlite3.IntegrityError as exc:
        raise ValueError("Identifier is already registered") from exc
    return {"id": account_id, "identifier": normalized, "role": "participant"}

from __future__ import annotations

from app.auth.service import (
    allow_login,
    create_session,
    normalize_identifier,
    revoke_account_sessions,
    revoke_session,
    verify_password,
)
from app.db.connection import get_connection
from app.services.credential_validation import is_valid_email


def login(identifier: str, password: str) -> tuple[dict, str, str]:
    normalized = normalize_identifier(identifier)
    if not allow_login(normalized):
        raise ValueError("Too many login attempts; try again later")
    if not is_valid_email(normalized):
        raise ValueError("Invalid credentials")
    with get_connection() as db:
        row = db.execute(
            "SELECT id, identifier, password_hash, role, disabled_at FROM accounts WHERE identifier = ?",
            (normalized,),
        ).fetchone()
    if not row or row["disabled_at"] or not verify_password(row["password_hash"], password):
        raise ValueError("Invalid credentials")
    revoke_account_sessions(row["id"])
    raw_session, csrf, _ = create_session(row["id"])
    account = {"id": row["id"], "identifier": row["identifier"], "role": row["role"]}
    return account, raw_session, csrf


def logout(raw_session: str) -> None:
    revoke_session(raw_session)


def account_from_session(session: dict) -> dict:
    return {"id": session["account_id"], "identifier": session["identifier"], "role": session["role"]}

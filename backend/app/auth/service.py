from __future__ import annotations

import hashlib
import os
import secrets
import uuid
from collections import defaultdict, deque
from datetime import UTC, datetime, timedelta

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, VerifyMismatchError

from app.db.connection import transaction

PASSWORDS = PasswordHasher()
SESSION_TTL_SECONDS = 8 * 60 * 60
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
_LOGIN_ATTEMPTS: dict[str, deque[datetime]] = defaultdict(deque)


def now() -> datetime:
    return datetime.now(UTC)


def normalize_identifier(identifier: str) -> str:
    return identifier.strip().lower()


def normalize_name(name: str) -> str:
    return name.strip().casefold()


def hash_password(password: str) -> str:
    return PASSWORDS.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return PASSWORDS.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError):
        return False


def allow_login(identifier: str, limit: int = 10, window_seconds: int = 300) -> bool:
    cutoff = now() - timedelta(seconds=window_seconds)
    attempts = _LOGIN_ATTEMPTS[normalize_identifier(identifier)]
    while attempts and attempts[0] < cutoff:
        attempts.popleft()
    if len(attempts) >= limit:
        return False
    attempts.append(now())
    return True


def create_session(account_id: str) -> tuple[str, str, datetime]:
    raw_id = secrets.token_urlsafe(32)
    session_id = hashlib.sha256(raw_id.encode()).hexdigest()
    csrf = secrets.token_urlsafe(24)
    expires = now() + timedelta(seconds=SESSION_TTL_SECONDS)
    with transaction(immediate=True) as db:
        db.execute(
            "INSERT INTO sessions (id, account_id, expires_at, created_at, csrf_token) VALUES (?, ?, ?, ?, ?)",
            (session_id, account_id, expires.isoformat(), now().isoformat(), csrf),
        )
    return raw_id, csrf, expires


def revoke_session(raw_id: str) -> None:
    session_id = hashlib.sha256(raw_id.encode()).hexdigest()
    with transaction(immediate=True) as db:
        db.execute("UPDATE sessions SET revoked_at = ? WHERE id = ?", (now().isoformat(), session_id))


def revoke_account_sessions(account_id: str) -> None:
    with transaction(immediate=True) as db:
        db.execute(
            "UPDATE sessions SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL",
            (now().isoformat(), account_id),
        )


def session_record(raw_id: str) -> dict | None:
    session_id = hashlib.sha256(raw_id.encode()).hexdigest()
    from app.db.connection import get_connection

    with get_connection() as db:
        row = db.execute(
            """SELECT s.*, a.identifier, a.role, a.disabled_at
               FROM sessions s JOIN accounts a ON a.id = s.account_id
               WHERE s.id = ?""",
            (session_id,),
        ).fetchone()
    if not row or row["revoked_at"] or row["disabled_at"]:
        return None
    if datetime.fromisoformat(row["expires_at"]) <= now():
        return None
    return dict(row)


def new_account_id() -> str:
    return str(uuid.uuid4())

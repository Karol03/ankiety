from __future__ import annotations

import sqlite3
from datetime import UTC, datetime, timedelta

from app.db.connection import get_connection, transaction
from app.api.messages import REGISTRATION_CLOSED

REGISTRATION_CLOSED_MESSAGE = REGISTRATION_CLOSED


class RegistrationClosedError(Exception):
    pass


def _parse(value: str | None) -> datetime | None:
    return datetime.fromisoformat(value) if value else None


def get_state(conn: sqlite3.Connection, now: datetime | None = None) -> dict:
    now = now or datetime.now(UTC)
    row = conn.execute("SELECT enabled, open_until FROM registration_settings WHERE id = 1").fetchone()
    enabled, open_until = (bool(row["enabled"]), row["open_until"]) if row else (True, None)
    deadline = _parse(open_until)
    is_open = enabled and (deadline is None or now < deadline)
    return {"enabled": enabled, "open": is_open, "open_until": open_until if enabled else None}


def set_state(
    conn: sqlite3.Connection, enabled: bool, duration_minutes: int | None, now: datetime | None = None
) -> dict:
    now = now or datetime.now(UTC)
    open_until = None
    if enabled and duration_minutes:
        open_until = (now + timedelta(minutes=duration_minutes)).isoformat()
    conn.execute(
        """INSERT INTO registration_settings (id, enabled, open_until, updated_at) VALUES (1, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET enabled = excluded.enabled,
             open_until = excluded.open_until, updated_at = excluded.updated_at""",
        (int(enabled), open_until, now.isoformat()),
    )
    return get_state(conn, now)


def current_state() -> dict:
    with get_connection() as conn:
        return get_state(conn)


def update_state(enabled: bool, duration_minutes: int | None) -> dict:
    with transaction(immediate=True) as conn:
        return set_state(conn, enabled, duration_minutes)


def status() -> dict:
    state = current_state()
    return {
        "open": state["open"],
        "open_until": state["open_until"] if state["open"] else None,
        "message": None if state["open"] else REGISTRATION_CLOSED_MESSAGE,
    }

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
    row = conn.execute(
        "SELECT enabled, open_from, open_until FROM registration_settings WHERE id = 1"
    ).fetchone()
    enabled, open_from, open_until = (
        (bool(row["enabled"]), row["open_from"], row["open_until"]) if row else (True, None, None)
    )
    start, deadline = _parse(open_from), _parse(open_until)
    is_open = enabled and (start is None or now >= start) and (deadline is None or now < deadline)
    return {
        "enabled": enabled,
        "open": is_open,
        "open_from": open_from if enabled else None,
        "open_until": open_until if enabled else None,
    }


def set_state(
    conn: sqlite3.Connection,
    enabled: bool,
    duration_minutes: int | None,
    now: datetime | None = None,
    open_from: datetime | None = None,
    open_until: datetime | None = None,
) -> dict:
    """Open or close registration.

    When enabling: ``duration_minutes`` opens it now for that long; otherwise
    ``open_from`` / ``open_until`` set an optional start and end (both
    timezone-aware). Without any of them it stays open until closed.
    """
    now = now or datetime.now(UTC)
    start = end = None
    if enabled:
        if duration_minutes:
            end = now + timedelta(minutes=duration_minutes)
        else:
            start, end = open_from, open_until
            if end is not None and end <= now:
                raise ValueError("Registration end must be in the future")
            if start is not None and end is not None and start >= end:
                raise ValueError("Registration must open before it closes")
            if start is not None and start <= now:
                start = None  # already started: simply open now
    conn.execute(
        """INSERT INTO registration_settings (id, enabled, open_from, open_until, updated_at)
           VALUES (1, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET enabled = excluded.enabled,
             open_from = excluded.open_from, open_until = excluded.open_until,
             updated_at = excluded.updated_at""",
        (
            int(enabled),
            start.astimezone(UTC).isoformat() if start else None,
            end.astimezone(UTC).isoformat() if end else None,
            now.isoformat(),
        ),
    )
    return get_state(conn, now)


def current_state() -> dict:
    with get_connection() as conn:
        return get_state(conn)


def update_state(
    enabled: bool,
    duration_minutes: int | None,
    open_from: datetime | None = None,
    open_until: datetime | None = None,
) -> dict:
    with transaction(immediate=True) as conn:
        return set_state(conn, enabled, duration_minutes, open_from=open_from, open_until=open_until)


def status() -> dict:
    state = current_state()
    return {
        "open": state["open"],
        "open_until": state["open_until"] if state["open"] else None,
        "message": None if state["open"] else REGISTRATION_CLOSED_MESSAGE,
    }

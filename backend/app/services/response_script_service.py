from __future__ import annotations

import sqlite3
from datetime import UTC, datetime

from app.db.connection import transaction


def _response_exists(db: sqlite3.Connection, response_id: str) -> bool:
    return (
        db.execute("SELECT 1 FROM response_snapshots WHERE id = ?", (response_id,)).fetchone()
        is not None
    )


def save_script(response_id: str, content: str) -> dict[str, str]:
    updated_at = datetime.now(UTC).isoformat()
    with transaction(immediate=True) as db:
        if not _response_exists(db, response_id):
            raise LookupError("Response not found")
        db.execute(
            """INSERT INTO response_scripts (response_id, content, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(response_id) DO UPDATE
               SET content = excluded.content, updated_at = excluded.updated_at""",
            (response_id, content, updated_at),
        )
    return {"response_id": response_id, "content": content, "updated_at": updated_at}


def remove_script(response_id: str) -> dict[str, object]:
    with transaction(immediate=True) as db:
        if not _response_exists(db, response_id):
            raise LookupError("Response not found")
        deleted = db.execute("DELETE FROM response_scripts WHERE response_id = ?", (response_id,))
        if deleted.rowcount == 0:
            raise LookupError("Script not found")
    return {"response_id": response_id, "removed": True}

from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

ROOT = Path(__file__).resolve().parents[2]
DB_PATH = Path(os.getenv("SURVEY_DB_PATH", str(ROOT / "data" / "survey.sqlite3")))
MIGRATIONS_DIR = ROOT / "migrations"
SCHEMA_PATH = MIGRATIONS_DIR / "001_initial.sql"


def sqlite_version() -> tuple[int, int, int]:
    return tuple(int(part) for part in sqlite3.sqlite_version.split("."))  # type: ignore[return-value]


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(str(DB_PATH), timeout=5.0, isolation_level=None)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA journal_mode = WAL")
    connection.execute("PRAGMA busy_timeout = 5000")
    return connection


def initialize_database() -> None:
    with get_connection() as connection:
        connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        connection.execute("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)")
        for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
            if path == SCHEMA_PATH:
                continue
            if connection.execute("SELECT 1 FROM schema_migrations WHERE name = ?", (path.name,)).fetchone():
                continue
            connection.executescript(path.read_text(encoding="utf-8"))
            connection.execute("INSERT INTO schema_migrations (name) VALUES (?)", (path.name,))


@contextmanager
def transaction(immediate: bool = False) -> Iterator[sqlite3.Connection]:
    connection = get_connection()
    try:
        connection.execute("BEGIN IMMEDIATE" if immediate else "BEGIN")
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()

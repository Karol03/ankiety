from pathlib import Path

from app.db.connection import get_connection


def backup_database(destination: str | Path) -> None:
    target = Path(destination)
    target.parent.mkdir(parents=True, exist_ok=True)
    source = get_connection()
    backup = __import__("sqlite3").connect(str(target))
    try:
        source.backup(backup)
    finally:
        backup.close()
        source.close()

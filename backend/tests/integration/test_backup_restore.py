from app.db.backup import backup_database
from app.db.connection import get_connection


def test_database_backup_contains_schema(client, tmp_path):
    destination = tmp_path / "backup.sqlite3"
    backup_database(destination)
    with __import__("sqlite3").connect(destination) as db:
        tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
    assert "accounts" in tables
    assert "response_snapshots" in tables

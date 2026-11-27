from datetime import UTC, datetime, timedelta

from app.db import connection
from app.services import registration_service as svc

NOW = datetime(2026, 1, 1, 12, 0, tzinfo=UTC)


def _conn(tmp_path, monkeypatch):
    monkeypatch.setattr(connection, "DB_PATH", tmp_path / "reg.sqlite3")
    connection.initialize_database()
    return connection.get_connection()


def test_default_open_and_disable(tmp_path, monkeypatch):
    conn = _conn(tmp_path, monkeypatch)
    assert svc.get_state(conn, NOW) == {"enabled": True, "open": True, "open_until": None}
    assert svc.set_state(conn, False, None, NOW)["open"] is False
    assert svc.REGISTRATION_CLOSED_MESSAGE == "Nie chcemy Cię tutaj. Proszę, nawet nie próbuj.."


def test_duration_expiry_and_reenable(tmp_path, monkeypatch):
    conn = _conn(tmp_path, monkeypatch)
    state = svc.set_state(conn, True, 10, NOW)
    assert state["open"] and state["open_until"] == (NOW + timedelta(minutes=10)).isoformat()
    assert svc.get_state(conn, NOW + timedelta(minutes=9))["open"] is True
    assert svc.get_state(conn, NOW + timedelta(minutes=10))["open"] is False
    reopened = svc.set_state(conn, True, None, NOW + timedelta(minutes=20))
    assert reopened == {"enabled": True, "open": True, "open_until": None}

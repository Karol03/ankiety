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
    assert svc.get_state(conn, NOW) == {"enabled": True, "open": True, "open_from": None, "open_until": None}
    assert svc.set_state(conn, False, None, NOW)["open"] is False
    assert svc.REGISTRATION_CLOSED_MESSAGE == "Rejestracja zostanie włączona niebawem. Zostańcie z nami!"


def test_duration_expiry_and_reenable(tmp_path, monkeypatch):
    conn = _conn(tmp_path, monkeypatch)
    state = svc.set_state(conn, True, 10, NOW)
    assert state["open"] and state["open_until"] == (NOW + timedelta(minutes=10)).isoformat()
    assert svc.get_state(conn, NOW + timedelta(minutes=9))["open"] is True
    assert svc.get_state(conn, NOW + timedelta(minutes=10))["open"] is False
    reopened = svc.set_state(conn, True, None, NOW + timedelta(minutes=20))
    assert reopened == {"enabled": True, "open": True, "open_from": None, "open_until": None}


def test_scheduled_window_opens_and_closes(tmp_path, monkeypatch):
    conn = _conn(tmp_path, monkeypatch)
    start, end = NOW + timedelta(hours=1), NOW + timedelta(hours=3)
    state = svc.set_state(conn, True, None, NOW, open_from=start, open_until=end)
    assert state["open"] is False and state["open_from"] == start.isoformat()
    assert svc.get_state(conn, start - timedelta(seconds=1))["open"] is False
    assert svc.get_state(conn, start)["open"] is True
    assert svc.get_state(conn, end)["open"] is False


def test_start_in_the_past_opens_immediately_and_bad_ranges_fail(tmp_path, monkeypatch):
    import pytest

    conn = _conn(tmp_path, monkeypatch)
    state = svc.set_state(conn, True, None, NOW, open_from=NOW - timedelta(hours=1), open_until=NOW + timedelta(hours=1))
    assert state["open"] is True and state["open_from"] is None
    with pytest.raises(ValueError):
        svc.set_state(conn, True, None, NOW, open_until=NOW - timedelta(minutes=1))
    with pytest.raises(ValueError):
        svc.set_state(conn, True, None, NOW, open_from=NOW + timedelta(hours=2), open_until=NOW + timedelta(hours=1))

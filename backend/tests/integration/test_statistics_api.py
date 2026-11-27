import sqlite3
import uuid

from conftest import auth_headers

from app.auth.service import hash_password
from app.db import connection
from app.services import statistics_service


def test_admin_can_configure_and_refresh_statistics(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    csrf = login.cookies.get("survey_csrf")
    configuration = client.put(
        "/api/admin/statistics/configuration",
        headers={"X-CSRF-Token": csrf},
        json={"selected_question_ids": ["question-1"], "compilation_rules": {}},
    )
    assert configuration.status_code == 200
    refreshed = client.post("/api/admin/statistics/refresh", headers={"X-CSRF-Token": csrf})
    assert refreshed.status_code == 200
    assert refreshed.json()["state"] == "empty"


def test_participant_cannot_view_statistics(client):
    client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert client.get("/api/admin/statistics").status_code == 403
    client.post("/api/auth/logout", headers={"X-CSRF-Token": login.cookies.get("survey_csrf")})


def test_empty_statistics_cannot_be_presented(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    csrf = login.cookies.get("survey_csrf")
    response = client.post(
        "/api/admin/statistics/present",
        headers={"X-CSRF-Token": csrf},
        json={"snapshot_id": "missing"},
    )
    assert response.status_code == 422


def test_statistics_aggregate_incomplete_and_revisioned_responses(client):
    participant_id = str(uuid.uuid4())
    submission_id = str(uuid.uuid4())
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO accounts (id, identifier, password_hash, role, created_at)
               VALUES (?, ?, ?, 'participant', datetime('now'))""",
            (participant_id, "guest@test.local", hash_password("Correct-Horse-Battery-9")),
        )
        db.execute(
            """INSERT INTO page_submissions
               (id, participant_id, page_id, page_revision, idempotency_key, payload_hash, submitted_at)
               VALUES (?, ?, 'page-1', 1, ?, 'hash', datetime('now'))""",
            (submission_id, participant_id, str(uuid.uuid4())),
        )
        db.execute(
            """INSERT INTO response_snapshots
               (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
               VALUES (?, ?, 'question-1', 1, 'Name', ?)""",
            (str(uuid.uuid4()), submission_id, '"Guest"'),
        )
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    csrf = login.cookies.get("survey_csrf")
    client.put(
        "/api/admin/statistics/configuration",
        headers={"X-CSRF-Token": csrf},
        json={"selected_question_ids": ["question-1"], "compilation_rules": {}},
    )
    result = client.post("/api/admin/statistics/refresh", headers={"X-CSRF-Token": csrf}).json()
    assert result["headline"]["submission_count"] == 1
    assert result["headline"]["completed_count"] == 0
    assert result["headline"]["incomplete_count"] == 1
    assert result["question_summaries"][0]["question_revision"] == 1


def test_statistics_aggregate_all_response_kinds_and_zero_counts(client):
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES
               ('choice-q', 'page-1', 2, 'Choice', '{"kind":"choice","options":["Yes","No","Maybe"]}', 0, 1),
               ('number-q', 'page-2', 1, 'Number', '{"kind":"number","unit":"kg"}', 0, 1),
               ('scale-q', 'page-1', 3, 'Scale', '{"kind":"scale","min":1,"max":3}', 0, 1)"""
        )
    participant_id = str(uuid.uuid4())
    submission_id = str(uuid.uuid4())
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO accounts (id, identifier, password_hash, role, created_at)
               VALUES (?, ?, ?, 'participant', datetime('now'))""",
            (participant_id, "all-kinds@test.local", hash_password("Correct-Horse-Battery-9")),
        )
        for page_id in ("page-1", "page-2"):
            db.execute(
                """INSERT INTO page_submissions
                   (id, participant_id, page_id, page_revision, idempotency_key, payload_hash, submitted_at)
                   VALUES (?, ?, ?, 1, ?, 'hash', datetime('now'))""",
                (str(uuid.uuid4()), participant_id, page_id, str(uuid.uuid4())),
            )
        submission_id = db.execute(
            "SELECT id FROM page_submissions WHERE participant_id = ? AND page_id = 'page-1'",
            (participant_id,),
        ).fetchone()["id"]
        second_submission = db.execute(
            "SELECT id FROM page_submissions WHERE participant_id = ? AND page_id = 'page-2'",
            (participant_id,),
        ).fetchone()["id"]
        for submission, question_id, value, prompt in (
            (submission_id, "choice-q", '"Yes"', "Choice"),
            (submission_id, "scale-q", "2", "Scale"),
            (second_submission, "number-q", "10", "Number"),
        ):
            db.execute(
                """INSERT INTO response_snapshots
                   (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
                   VALUES (?, ?, ?, 1, ?, ?)""",
                (str(uuid.uuid4()), submission, question_id, prompt, value),
            )
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    csrf = login.cookies.get("survey_csrf")
    client.put(
        "/api/admin/statistics/configuration",
        headers={"X-CSRF-Token": csrf},
        json={"selected_question_ids": ["choice-q", "number-q", "scale-q"], "compilation_rules": {}},
    )
    result = client.post("/api/admin/statistics/refresh", headers={"X-CSRF-Token": csrf}).json()
    summaries = {item["question_id"]: item for item in result["question_summaries"]}
    assert summaries["choice-q"]["distribution"] == {"Yes": 1, "No": 0, "Maybe": 0}
    assert summaries["scale-q"]["distribution"] == {"1": 0, "2": 1, "3": 0}
    assert summaries["number-q"]["numeric"]["average"] == 10


def test_statistics_numeric_single_and_multi_unit(client):
    participant_id = str(uuid.uuid4())
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('kg-q', 'page-2', 1, 'Weight', '{"kind":"number","unit":"kg"}', 0, 1),
                      ('time-q', 'page-2', 2, 'Time', '{"kind":"number","units":["seconds","minutes"]}', 0, 1)"""
        )
        db.execute(
            """INSERT INTO accounts (id, identifier, password_hash, role, created_at)
               VALUES (?, 'num@test.local', ?, 'participant', datetime('now'))""",
            (participant_id, hash_password("Correct-Horse-Battery-9")),
        )
        submission_id = str(uuid.uuid4())
        db.execute(
            """INSERT INTO page_submissions
               (id, participant_id, page_id, page_revision, idempotency_key, payload_hash, submitted_at)
               VALUES (?, ?, 'page-2', 1, ?, 'hash', datetime('now'))""",
            (submission_id, participant_id, str(uuid.uuid4())),
        )
        for qid, value in (("kg-q", "70"), ("time-q", '{"value": 30, "unit": "seconds"}')):
            db.execute(
                """INSERT INTO response_snapshots
                   (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
                   VALUES (?, ?, ?, 1, 'p', ?)""",
                (str(uuid.uuid4()), submission_id, qid, value),
            )
    csrf = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    ).cookies.get("survey_csrf")
    client.put(
        "/api/admin/statistics/configuration",
        headers={"X-CSRF-Token": csrf},
        json={"selected_question_ids": ["kg-q", "time-q"], "compilation_rules": {}},
    )
    result = client.post("/api/admin/statistics/refresh", headers={"X-CSRF-Token": csrf}).json()
    summaries = {item["question_id"]: item for item in result["question_summaries"]}
    assert summaries["kg-q"]["unit"] == "kg" and summaries["kg-q"]["numeric"]["average"] == 70
    assert summaries["time-q"]["units"] == ["seconds", "minutes"]
    assert summaries["time-q"]["by_unit"]["seconds"]["count"] == 1


def test_statistics_returns_unavailable_when_database_is_unavailable(monkeypatch):
    def unavailable(_event_key):
        raise sqlite3.OperationalError("locked")

    monkeypatch.setattr(statistics_service.statistics_repository, "get_configuration", unavailable)
    assert statistics_service.calculate_snapshot()["state"] == "unavailable"


def test_latest_statistics_returns_unavailable_when_database_is_unavailable(monkeypatch):
    def unavailable():
        raise sqlite3.OperationalError("locked")

    monkeypatch.setattr(statistics_service.statistics_repository, "fetch_latest_snapshot", unavailable)
    assert statistics_service.latest_snapshot()["state"] == "unavailable"


def test_statistics_endpoint_returns_unavailable_when_database_is_unavailable(client, monkeypatch):
    def unavailable():
        raise sqlite3.OperationalError("locked")

    monkeypatch.setattr(statistics_service.statistics_repository, "fetch_latest_snapshot", unavailable)
    client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    response = client.get("/api/admin/statistics")
    assert response.status_code == 200
    assert response.json()["state"] == "unavailable"

import json
import uuid

from conftest import auth_headers

from app.auth.service import hash_password
from app.db import connection


def admin_login(client):
    response = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert response.status_code == 200
    return {"X-CSRF-Token": response.cookies.get("survey_csrf")}


def create_participant_with_response() -> str:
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
               VALUES (?, ?, 'page-1', 1, 'participant-key', 'hash', datetime('now'))""",
            (submission_id, participant_id),
        )
        db.execute(
            """INSERT INTO response_snapshots
               (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
               VALUES (?, ?, 'question-1', 1, 'Name', ?)""",
            (str(uuid.uuid4()), submission_id, json.dumps("Ada")),
        )
    return participant_id


def test_participant_profile_is_explicit_and_removal_is_destructive(client):
    participant_id = create_participant_with_response()
    headers = admin_login(client)

    listing = client.get("/api/admin/participants")
    assert listing.status_code == 200
    assert listing.json()["participants"][0]["answered_count"] == 1
    assert "response" not in json.dumps(listing.json())

    profile = client.get(f"/api/admin/participants/{participant_id}")
    assert profile.status_code == 200
    assert profile.json()["responses"][0]["response"] == "Ada"

    removed = client.delete(f"/api/admin/participants/{participant_id}", headers=headers)
    assert removed.status_code == 200
    assert removed.json()["status"] == "removed"
    assert removed.json()["deleted_response_count"] == 1

    with connection.get_connection() as db:
        assert db.execute("SELECT COUNT(*) AS count FROM page_submissions WHERE participant_id = ?", (participant_id,)).fetchone()["count"] == 0
        assert db.execute(
            """SELECT COUNT(*) AS count FROM response_snapshots rs
               JOIN page_submissions ps ON ps.id = rs.submission_id
               WHERE ps.participant_id = ?""",
            (participant_id,),
        ).fetchone()["count"] == 0

    assert client.get(f"/api/admin/participants/{participant_id}").status_code == 404
    with connection.get_connection() as db:
        assert db.execute("SELECT COUNT(*) FROM accounts WHERE id = ?", (participant_id,)).fetchone()[0] == 0
    repeated = client.delete(f"/api/admin/participants/{participant_id}", headers=headers)
    assert repeated.status_code == 404


def test_participant_cannot_access_management_endpoints(client):
    client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert client.get("/api/admin/participants").status_code == 403

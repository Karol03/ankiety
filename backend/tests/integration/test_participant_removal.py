import json
import uuid

import pytest
from conftest import auth_headers

from app.auth.service import create_session, hash_password, session_record
from app.db import connection
from app.services import participant_repository


def admin_login(client):
    response = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert response.status_code == 200
    return {"X-CSRF-Token": response.cookies.get("survey_csrf")}


def seed_participant() -> tuple[str, str]:
    participant_id = str(uuid.uuid4())
    submission_id = str(uuid.uuid4())
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO accounts (id, identifier, password_hash, role, created_at)
               VALUES (?, ?, ?, 'participant', datetime('now'))""",
            (participant_id, f"{participant_id}@test.local", hash_password("Correct-Horse-Battery-9")),
        )
        db.execute(
            """INSERT INTO page_submissions
               (id, participant_id, page_id, page_revision, idempotency_key, payload_hash, submitted_at)
               VALUES (?, ?, 'page-1', 1, ?, 'hash', datetime('now'))""",
            (submission_id, participant_id, f"key-{participant_id}"),
        )
        db.execute(
            """INSERT INTO response_snapshots
               (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
               VALUES (?, ?, 'question-1', 1, 'Name', ?)""",
            (str(uuid.uuid4()), submission_id, json.dumps("Ada")),
        )
    return participant_id, submission_id


def test_removal_requires_csrf_and_invalidates_latest_statistics(client):
    participant_id, _ = seed_participant()
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO statistics_configurations
               (id, event_key, selected_question_ids, compilation_rules, created_at, updated_at, revision)
               VALUES ('config-removal', 'current', '["question-1"]', '{}', datetime('now'), datetime('now'), 1)"""
        )
        db.execute(
            """INSERT INTO statistics_snapshots
               (id, configuration_id, dataset_as_of, extracted_at, invited_count,
                submission_count, completed_count, incomplete_count, completion_rate,
                state, headline_json, question_summaries_json)
               VALUES ('snapshot-removal', 'config-removal', datetime('now'), datetime('now'),
                1, 1, 0, 1, 0, 'ready', '{"submission_count":1}', '[{"response":"Ada"}]')"""
        )
    headers = admin_login(client)
    assert client.delete(f"/api/admin/participants/{participant_id}").status_code == 403
    response = client.delete(f"/api/admin/participants/{participant_id}", headers=headers)
    assert response.status_code == 200
    statistics = client.get("/api/admin/statistics")
    assert statistics.json()["state"] == "unavailable"
    assert statistics.json()["question_summaries"] == []


def test_failed_removal_rolls_back_all_changes(client, monkeypatch):
    participant_id, submission_id = seed_participant()

    def fail(_db):
        raise RuntimeError("simulated failure at the last step")

    monkeypatch.setattr(participant_repository, "_invalidate_statistics", fail)
    with pytest.raises(RuntimeError):
        participant_repository.remove(participant_id)

    with connection.get_connection() as db:
        assert db.execute("SELECT COUNT(*) FROM accounts WHERE id = ?", (participant_id,)).fetchone()[0] == 1
        assert db.execute("SELECT COUNT(*) AS count FROM page_submissions WHERE id = ?", (submission_id,)).fetchone()["count"] == 1
        assert db.execute(
            """SELECT COUNT(*) AS count FROM response_snapshots
               WHERE submission_id = ?""",
            (submission_id,),
        ).fetchone()["count"] == 1


def test_removed_participant_session_and_submission_are_denied(client):
    participant_id, _ = seed_participant()
    raw_session, _, _ = create_session(participant_id)
    participant_repository.remove(participant_id)
    assert session_record(raw_session) is None

    from app.services.submission_service import submit_page

    with pytest.raises(ValueError, match="access is no longer available"):
        submit_page(participant_id, "page-1", {"idempotency_key": "blocked-key", "page_revision": 1, "responses": []})

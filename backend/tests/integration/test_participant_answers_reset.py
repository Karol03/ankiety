import uuid

from conftest import auth_headers

from app.db import connection
from app.db.connection import transaction

PASSWORD = "Correct-Horse-Battery-9"


def _login(client, identifier: str) -> dict[str, str]:
    client.post("/api/auth/logout", headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": identifier, "password": PASSWORD}, headers=auth_headers(client))
    assert login.status_code == 200, login.text
    return {"X-CSRF-Token": login.cookies.get("survey_csrf")}


def _register(client, name="Xavier", identifier="person@test.local"):
    return client.post(
        "/api/auth/register",
        json={"name": name, "identifier": identifier, "password": PASSWORD},
        headers=auth_headers(client),
    )


def _setup(client) -> str:
    """Page 1 has question-1 (text, required) and q-age (number); page 2 is emptied."""
    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('q-age', 'page-1', 2, 'Wiek', '{"kind":"number"}', 0, 1)"""
        )
        db.execute("UPDATE survey_pages SET active = 0 WHERE id = 'page-2'")
    _register(client)
    headers = _login(client, "person@test.local")
    page = client.get("/api/survey/pages/page-1", headers=headers).json()
    submitted = client.post(
        "/api/survey/pages/page-1/submissions",
        headers=headers,
        json={"page_revision": page["revision"], "idempotency_key": str(uuid.uuid4()),
              "responses": [{"question_id": "question-1", "value": "Ada"}, {"question_id": "q-age", "value": 30}]},
    )
    assert submitted.status_code == 201
    assert client.get("/api/survey/progress", headers=headers).json()["status"] == "completed"
    return client.get("/api/auth/me").json()["account"]["id"]


def test_clearing_one_answer_asks_only_that_question_again(client):
    participant_id = _setup(client)
    admin = _login(client, "admin@test.local")
    cleared = client.delete(f"/api/admin/participants/{participant_id}/responses/q-age", headers=admin)
    assert cleared.status_code == 200
    assert cleared.json()["cleared_response_count"] == 1
    progress = {q["question_id"]: q["answered"] for q in client.get("/api/admin/participants").json()["participants"][0]["questions"]}
    assert progress == {"question-1": True, "q-age": False}
    assert client.delete(f"/api/admin/participants/{participant_id}/responses/q-age", headers=admin).status_code == 404

    headers = _login(client, "person@test.local")
    progress = client.get("/api/survey/progress", headers=headers).json()
    assert progress["status"] == "in_progress" and progress["page_id"] == "page-1"
    page = client.get("/api/survey/pages/page-1", headers=headers).json()
    assert [q["id"] for q in page["questions"]] == ["q-age"]
    again = client.post(
        "/api/survey/pages/page-1/submissions",
        headers=headers,
        json={"page_revision": page["revision"], "idempotency_key": str(uuid.uuid4()),
              "responses": [{"question_id": "q-age", "value": 41}]},
    )
    assert again.status_code == 201, again.text
    assert again.json()["next"]["kind"] == "completed"

    _login(client, "admin@test.local")
    profile = client.get(f"/api/admin/participants/{participant_id}").json()
    assert sorted((r["question_id"], r["response"]) for r in profile["responses"]) == [("q-age", 41), ("question-1", "Ada")]


def test_clearing_all_answers_restarts_the_survey(client):
    participant_id = _setup(client)
    admin = _login(client, "admin@test.local")
    cleared = client.delete(f"/api/admin/participants/{participant_id}/responses", headers=admin)
    assert cleared.status_code == 200 and cleared.json()["cleared_response_count"] == 2
    assert client.get(f"/api/admin/participants/{participant_id}").json()["responses"] == []

    headers = _login(client, "person@test.local")
    page = client.get("/api/survey/pages/page-1", headers=headers).json()
    assert [q["id"] for q in page["questions"]] == ["question-1", "q-age"]


def test_removed_participant_frees_email_and_name(client):
    participant_id = _setup(client)
    admin = _login(client, "admin@test.local")
    assert client.delete(f"/api/admin/participants/{participant_id}", headers=admin).status_code == 200
    with connection.get_connection() as db:
        assert db.execute("SELECT COUNT(*) FROM accounts WHERE id = ?", (participant_id,)).fetchone()[0] == 0
        assert db.execute("SELECT COUNT(*) FROM sessions WHERE account_id = ?", (participant_id,)).fetchone()[0] == 0
    client.post("/api/auth/logout", headers=admin)
    again = _register(client)
    assert again.status_code in (200, 201), again.text
    _login(client, "person@test.local")


def test_clearing_requires_admin_and_csrf(client):
    participant_id = _setup(client)
    assert client.delete(f"/api/admin/participants/{participant_id}/responses").status_code == 403
    _login(client, "admin@test.local")
    assert client.delete(f"/api/admin/participants/{participant_id}/responses").status_code in (401, 403)
    assert client.delete("/api/admin/participants/nobody/responses", headers=_login(client, "admin@test.local")).status_code == 404

from __future__ import annotations

import uuid

from conftest import answer, auth_headers

from app.db.connection import get_connection
from app.services import question_script_service

PASSWORD = "Correct-Horse-Battery-9"


def _admin_headers(client) -> dict[str, str]:
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": PASSWORD},
        headers=auth_headers(client),
    )
    return {"X-CSRF-Token": login.cookies.get("survey_csrf")}


def _participant_headers(client) -> dict[str, str]:
    client.post("/api/auth/logout", headers=auth_headers(client))
    client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "person@test.local", "password": PASSWORD},
        headers=auth_headers(client),
    )
    login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": PASSWORD},
        headers=auth_headers(client),
    )
    return {"X-CSRF-Token": login.cookies.get("survey_csrf")}


def _question(script: str | None, kind: dict | None = None) -> dict:
    return {
        "page_id": "page-1",
        "prompt": "Ile lat?",
        "response_format": kind or {"kind": "number"},
        "required": False,
        "script": script,
    }


def _submit(client, headers, question_id: str, value) -> None:
    assert answer(client, headers, "question-1", "Ada").status_code == 201
    response = answer(client, headers, question_id, value)
    assert response.status_code == 201, response.text


def _run_for(question_id: str):
    with get_connection() as db:
        return db.execute("SELECT * FROM script_runs WHERE question_id = ?", (question_id,)).fetchone()


def test_admin_saves_script_on_question_and_it_is_listed(client):
    headers = _admin_headers(client)
    created = client.post("/api/admin/questions", headers=headers, json=_question("print(answer)"))
    assert created.status_code == 201
    question_id = created.json()["id"]
    listed = {q["id"]: q for q in client.get("/api/admin/questions").json()}
    assert listed[question_id]["script"] == "print(answer)"
    assert listed["question-1"]["script"] is None

    cleared = client.put(f"/api/admin/questions/{question_id}", headers=headers, json=_question("   "))
    assert cleared.status_code == 200
    assert {q["id"]: q for q in client.get("/api/admin/questions").json()}[question_id]["script"] is None


def test_script_with_syntax_error_is_rejected(client):
    headers = _admin_headers(client)
    response = client.post("/api/admin/questions", headers=headers, json=_question("print(answer"))
    assert response.status_code == 422
    assert "błąd składni" in response.text


def test_answer_runs_script_with_exact_answer(client):
    headers = _admin_headers(client)
    question_id = client.post(
        "/api/admin/questions", headers=headers, json=_question("print(repr(answer), type(answer).__name__)")
    ).json()["id"]
    participant = _participant_headers(client)
    _submit(client, participant, question_id, 42)

    run = _run_for(question_id)
    assert run["status"] == "succeeded"
    assert run["output"].strip() == "42 int"
    assert run["error"] == ""

    profile_id = client.get("/api/auth/me").json()["account"]["id"]
    client.post("/api/auth/logout", headers=participant)
    _admin_headers(client)
    profile = client.get(f"/api/admin/participants/{profile_id}").json()
    script_runs = {r["question_id"]: r["script_run"] for r in profile["responses"]}
    assert script_runs[question_id]["status"] == "succeeded"
    assert script_runs["question-1"] is None


def test_failing_script_records_error(client):
    headers = _admin_headers(client)
    failing = client.post("/api/admin/questions", headers=headers, json=_question("raise RuntimeError('boom')")).json()["id"]
    participant = _participant_headers(client)
    _submit(client, participant, failing, 7)
    run = _run_for(failing)
    assert run["status"] == "failed"
    assert "RuntimeError: boom" in run["error"]


def test_unanswered_question_does_not_run_script(client):
    headers = _admin_headers(client)
    question_id = client.post("/api/admin/questions", headers=headers, json=_question("print(answer)")).json()["id"]
    participant = _participant_headers(client)
    _submit(client, participant, question_id, None)
    assert _run_for(question_id) is None


def test_script_timeout(monkeypatch):
    monkeypatch.setattr(question_script_service, "SCRIPT_TIMEOUT_SECONDS", 1)
    result = question_script_service.run_script("while True: pass", "x")
    assert result["status"] == "timed_out"


def test_script_sees_only_answer():
    result = question_script_service.run_script("print(sorted(k for k in globals() if not k.startswith('__')))", "Ala")
    assert result == {"status": "succeeded", "output": "['answer']\n", "error": ""}


def test_script_can_import_web_libraries():
    result = question_script_service.run_script(
        "import requests, httpx\nprint(requests.__name__, httpx.__name__, answer)", "x"
    )
    assert result == {"status": "succeeded", "output": "requests httpx x\n", "error": ""}


def test_admin_sees_available_script_libraries(client):
    assert client.get("/api/admin/scripts/environment").status_code in (401, 403)
    _admin_headers(client)
    environment = client.get("/api/admin/scripts/environment").json()
    assert {library["name"] for library in environment["libraries"]} == {"requests", "httpx"}
    assert environment["python_version"].startswith("3.")
    assert environment["timeout_seconds"] > 0

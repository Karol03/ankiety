from __future__ import annotations

import uuid

import pytest
from fastapi.testclient import TestClient

from app.auth import service as auth_service
from app.auth.service import hash_password
from app.db import connection
from app.main import app

LIST_IMPORT_FIXTURES = {
    "valid": "\ufeff Alpha \r\n\r\nBeta\rGamma",
    "duplicate": "Alpha\n alpha",
    "overlong": "x" * 257,
    "over_count": "\n".join(str(index) for index in range(10001)),
    "unsupported_extension": "options.csv",
    "invalid_utf8": bytes([0xC3, 0x28]),
}


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(connection, "DB_PATH", tmp_path / "test.sqlite3")
    auth_service._LOGIN_ATTEMPTS.clear()
    connection.initialize_database()
    with connection.transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO accounts (id, identifier, password_hash, role, created_at)
               VALUES (?, ?, ?, 'administrator', datetime('now'))""",
            (str(uuid.uuid4()), "admin@test.local", hash_password("Correct-Horse-Battery-9")),
        )
        db.execute(
            """INSERT INTO survey_pages (id, position, title, revision) VALUES
               ('page-1', 1, 'First', 1), ('page-2', 2, 'Second', 1)"""
        )
        db.execute(
            """INSERT INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('question-1', 'page-1', 1, 'Name', '{"kind":"text"}', 1, 1)"""
        )
    with TestClient(app) as test_client:
        yield test_client


def answer(client: TestClient, headers: dict[str, str], question_id: str, value, page_id: str = "page-1"):
    """Answer the participant's current question (one question per screen)."""
    page = client.get(f"/api/survey/pages/{page_id}", headers=headers).json()
    assert page["questions"][0]["id"] == question_id, page
    return client.post(
        f"/api/survey/pages/{page_id}/submissions",
        json={
            "page_revision": page["revision"],
            "idempotency_key": str(uuid.uuid4()),
            "responses": [{"question_id": question_id, "value": value}],
        },
        headers=headers,
    )


def auth_headers(client: TestClient) -> dict[str, str]:
    token = client.get("/api/auth/csrf").json()["csrf_token"]
    return {"X-CSRF-Token": token}

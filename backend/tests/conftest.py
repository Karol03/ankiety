from __future__ import annotations

import os
import uuid

os.environ["SKIP_NAME_DATASET_WARMUP"] = "1"

import pytest
from fastapi.testclient import TestClient

from app.auth import service as auth_service
from app.auth.service import hash_password
from app.db import connection
from app.main import app
from app.services import credential_validation

KNOWN_NAMES = {"anna", "bella", "carla", "diana", "emma", "john", "smith"}


class StubNameDataset:
    def search(self, name: str) -> dict:
        known = name.casefold() in KNOWN_NAMES
        return {"first_name": {"rank": 1} if known else None, "last_name": None}


@pytest.fixture(autouse=True)
def stub_name_dataset(monkeypatch):
    monkeypatch.setattr(credential_validation, "_dataset", StubNameDataset())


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


def auth_headers(client: TestClient) -> dict[str, str]:
    token = client.get("/api/auth/csrf").json()["csrf_token"]
    return {"X-CSRF-Token": token}

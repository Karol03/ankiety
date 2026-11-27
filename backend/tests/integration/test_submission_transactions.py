from conftest import auth_headers


def register_and_login(client):
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    return client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )


def test_submission_is_final_and_idempotent(client):
    login = register_and_login(client)
    csrf = login.cookies.get("survey_csrf")
    headers = {"X-CSRF-Token": csrf}
    payload = {
        "page_revision": 1,
        "idempotency_key": "same-key-123",
        "responses": [{"question_id": "question-1", "value": "Ada"}],
    }

    first = client.post("/api/survey/pages/page-1/submissions", json=payload, headers=headers)
    assert first.status_code == 201
    retry = client.post("/api/survey/pages/page-1/submissions", json=payload, headers=headers)
    assert retry.status_code == 201
    assert retry.json()["submission_id"] == first.json()["submission_id"]

    page = client.get("/api/survey/pages/page-1")
    assert page.status_code == 409
    assert client.get("/api/survey/progress").json()["page_id"] == "page-2"


def test_required_response_and_csrf_are_enforced(client):
    login = register_and_login(client)
    payload = {
        "page_revision": 1,
        "idempotency_key": "missing-key-123",
        "responses": [],
    }
    assert client.post("/api/survey/pages/page-1/submissions", json=payload).status_code == 403
    response = client.post(
        "/api/survey/pages/page-1/submissions",
        json=payload,
        headers={"X-CSRF-Token": login.cookies.get("survey_csrf")},
    )
    assert response.status_code == 409


def test_list_choose_submission_accepts_one_option_and_rejects_invalid_values(client):
    from app.db.connection import transaction

    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('list-question', 'page-1', 2, 'Preference',
                       '{"kind":"list-choose","options":["Alpha","Beta"]}', 1, 1)"""
        )
        db.execute("UPDATE survey_pages SET revision = 2 WHERE id = 'page-1'")

    login = register_and_login(client)
    headers = {"X-CSRF-Token": login.cookies.get("survey_csrf")}
    invalid = client.post(
        "/api/survey/pages/page-1/submissions",
        json={
            "page_revision": 2,
            "idempotency_key": "invalid-list-123",
            "responses": [
                {"question_id": "question-1", "value": "Ada"},
                {"question_id": "list-question", "value": "Gamma"},
            ],
        },
        headers=headers,
    )
    assert invalid.status_code == 409

    valid = client.post(
        "/api/survey/pages/page-1/submissions",
        json={
            "page_revision": 2,
            "idempotency_key": "valid-list-123",
            "responses": [
                {"question_id": "question-1", "value": "Ada"},
                {"question_id": "list-question", "value": "Beta"},
            ],
        },
        headers=headers,
    )
    assert valid.status_code == 201


def test_optional_list_choose_question_can_be_skipped(client):
    from app.db.connection import transaction

    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('optional-list-question', 'page-1', 2, 'Optional preference',
                       '{"kind":"list-choose","options":["Alpha","Beta"]}', 0, 1)"""
        )
        db.execute("UPDATE survey_pages SET revision = 2 WHERE id = 'page-1'")

    login = register_and_login(client)
    response = client.post(
        "/api/survey/pages/page-1/submissions",
        json={
            "page_revision": 2,
            "idempotency_key": "optional-list-123",
            "responses": [{"question_id": "question-1", "value": "Ada"}],
        },
        headers={"X-CSRF-Token": login.cookies.get("survey_csrf")},
    )
    assert response.status_code == 201


def test_updating_list_options_preserves_historical_submitted_value(client):
    from app.db.connection import get_connection, transaction

    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('historical-list-question', 'page-1', 2, 'Preference',
                       '{"kind":"list-choose","options":["Alpha","Beta"]}', 1, 1)"""
        )
        db.execute("UPDATE survey_pages SET revision = 2 WHERE id = 'page-1'")

    participant_login = register_and_login(client)
    submitted = client.post(
        "/api/survey/pages/page-1/submissions",
        json={
            "page_revision": 2,
            "idempotency_key": "historical-list-123",
            "responses": [
                {"question_id": "question-1", "value": "Ada"},
                {"question_id": "historical-list-question", "value": "Alpha"},
            ],
        },
        headers={"X-CSRF-Token": participant_login.cookies.get("survey_csrf")},
    )
    assert submitted.status_code == 201

    admin_login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    updated = client.put(
        "/api/admin/questions/historical-list-question",
        json={
            "page_id": "page-1",
            "position": 2,
            "prompt": "Preference",
            "response_format": {"kind": "list-choose", "options": ["Gamma", "Delta"]},
            "required": True,
        },
        headers={"X-CSRF-Token": admin_login.cookies.get("survey_csrf")},
    )
    assert updated.status_code == 200

    with get_connection() as db:
        snapshot = db.execute(
            "SELECT response_value FROM response_snapshots WHERE question_id = ?",
            ("historical-list-question",),
        ).fetchone()
    assert snapshot is not None
    assert snapshot["response_value"] == '"Alpha"'

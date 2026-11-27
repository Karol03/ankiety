from conftest import auth_headers


def test_progress_and_current_page_contract(client):
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    assert login.status_code == 200
    assert client.get("/api/survey/progress").json()["page_id"] == "page-1"
    page = client.get("/api/survey/pages/page-1")
    assert page.status_code == 200
    assert page.json()["questions"][0]["required"] is True


def _submit(client, headers, key, values):
    return client.post(
        "/api/survey/pages/page-1/submissions",
        json={
            "page_revision": 2,
            "idempotency_key": key,
            "responses": [{"question_id": "question-1", "value": "Ada"}]
            + [{"question_id": qid, "value": value} for qid, value in values],
        },
        headers=headers,
    )


def test_number_range_and_unit_enforced_on_submission(client):
    from app.db.connection import transaction

    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('h-q', 'page-1', 2, 'Height', '{"kind":"number","unit":"cm","min":50,"max":250}', 0, 1),
                      ('t-q', 'page-1', 3, 'Time', '{"kind":"number","units":["seconds","minutes"],"min":0,"max":60}', 0, 1),
                      ('legacy-q', 'page-1', 4, 'Legacy', '{"kind":"number","unit":"kg"}', 0, 1)"""
        )
        db.execute("UPDATE survey_pages SET revision = 2 WHERE id = 'page-1'")
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    headers = {"X-CSRF-Token": login.cookies.get("survey_csrf")}

    for key, values in (
        ("bad-low-001", [("h-q", 20)]),
        ("bad-high-01", [("h-q", 251)]),
        ("bad-unit-01", [("t-q", {"value": 5, "unit": "hours"})]),
        ("bad-plain-1", [("t-q", 5)]),
        ("bad-range-1", [("t-q", {"value": 61, "unit": "minutes"})]),
    ):
        assert _submit(client, headers, key, values).status_code == 409
    assert client.get("/api/survey/progress").json()["page_id"] == "page-1"

    ok = _submit(client, headers, "good-key-01", [("h-q", 250), ("t-q", {"value": 30, "unit": "minutes"}), ("legacy-q", -5.5)])
    assert ok.status_code == 201

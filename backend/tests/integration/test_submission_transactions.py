from conftest import auth_headers


def register_and_login(client):
    client.post("/api/auth/register", json={"identifier": "person@test.local", "password": "Password123!"}, headers=auth_headers(client))
    return client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Password123!"},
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

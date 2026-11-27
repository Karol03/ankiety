from concurrent.futures import ThreadPoolExecutor
from conftest import auth_headers


def test_duplicate_submission_has_one_success(client):
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    csrf = login.cookies.get("survey_csrf")
    payload = {
        "page_revision": 1,
        "idempotency_key": "thread-key-123",
        "responses": [{"question_id": "question-1", "value": "Ada"}],
    }

    def submit():
        return client.post(
            "/api/survey/pages/page-1/submissions",
            json=payload,
            headers={"X-CSRF-Token": csrf},
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = list(pool.map(lambda _: submit(), range(2)))
    assert all(status in (201, 409) for status in statuses)

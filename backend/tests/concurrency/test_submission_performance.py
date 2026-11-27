import time
from conftest import auth_headers


def test_submission_path_has_small_workload_latency(client):
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    started = time.perf_counter()
    response = client.get("/api/survey/progress")
    elapsed = time.perf_counter() - started
    assert response.status_code == 200
    assert elapsed < 5

from conftest import auth_headers


def test_progress_and_current_page_contract(client):
    client.post("/api/auth/register", json={"identifier": "person@test.local", "password": "Password123!"}, headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": "person@test.local", "password": "Password123!"}, headers=auth_headers(client))
    assert login.status_code == 200
    assert client.get("/api/survey/progress").json()["page_id"] == "page-1"
    page = client.get("/api/survey/pages/page-1")
    assert page.status_code == 200
    assert page.json()["questions"][0]["required"] is True

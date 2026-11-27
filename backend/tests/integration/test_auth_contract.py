from conftest import auth_headers


def test_register_login_and_current_account(client):
    headers = auth_headers(client)
    registered = client.post(
        "/api/auth/register",
        json={"identifier": "person@test.local", "password": "Password123!"},
        headers=headers,
    )
    assert registered.status_code == 201

    login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    assert login.status_code == 200
    assert login.json()["account"]["role"] == "participant"
    assert login.json()["next"]["page_id"] == "page-1"

    current = client.get("/api/auth/me")
    assert current.status_code == 200
    assert current.json()["account"]["identifier"] == "person@test.local"


def test_invalid_login_and_no_recovery_endpoint(client):
    headers = auth_headers(client)
    response = client.post(
        "/api/auth/login",
        json={"identifier": "missing@test.local", "password": "Password123!"},
        headers=headers,
    )
    assert response.status_code == 401
    assert client.post("/api/auth/recover", json={}).status_code == 404

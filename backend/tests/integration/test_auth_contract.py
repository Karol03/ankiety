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


def _register(client, identifier="person@test.local"):
    return client.post(
        "/api/auth/register",
        json={"identifier": identifier, "password": "Password123!"},
        headers=auth_headers(client),
    )


def _set_registration(client, **body):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    csrf = {"X-CSRF-Token": login.cookies.get("survey_csrf")}
    assert client.put("/api/admin/registration", json=body, headers=csrf).status_code == 200
    client.post("/api/auth/logout", headers=csrf)


def test_registration_closed_blocks_signup_but_not_login(client):
    assert _register(client, "existing@test.local").status_code == 201
    assert client.get("/api/auth/registration-status").json() == {"open": True, "open_until": None, "message": None}
    _set_registration(client, enabled=False)

    status = client.get("/api/auth/registration-status").json()
    assert status["open"] is False and status["message"] == "We don't want you here. Get out of here."

    blocked = _register(client, "new@test.local")
    assert blocked.status_code == 403
    assert blocked.json() == {"code": "registration_closed", "message": status["message"], "field_errors": {}}
    assert client.post("/api/auth/register", json={"identifier": "x@test.local", "password": "Password123!"}).status_code == 403

    existing = client.post(
        "/api/auth/login",
        json={"identifier": "existing@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    assert existing.status_code == 200
    new_login = client.post(
        "/api/auth/login",
        json={"identifier": "new@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    assert new_login.status_code == 401


def test_registration_reopens_and_expires(client):
    _set_registration(client, enabled=False)
    _set_registration(client, enabled=True)
    assert _register(client).status_code == 201

    from app.db import connection

    with connection.transaction(immediate=True) as db:
        db.execute("UPDATE registration_settings SET open_until = '2000-01-01T00:00:00+00:00'")
    assert client.get("/api/auth/registration-status").json()["open"] is False
    assert _register(client, "late@test.local").status_code == 403

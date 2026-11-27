from conftest import auth_headers


def test_logout_requires_authentication(client):
    response = client.post("/api/auth/logout")

    assert response.status_code == 401
    assert response.json() == {
        "code": "authentication_required",
        "message": "Uwierzytelnienie jest wymagane",
        "field_errors": {},
    }


def test_authenticated_logout_returns_no_content_and_invalidates_session(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    csrf = {"X-CSRF-Token": login.cookies.get("survey_csrf")}

    response = client.post("/api/auth/logout", headers=csrf)

    assert response.status_code == 204
    assert response.content == b""
    assert client.get("/api/auth/me").status_code == 401


def test_register_login_and_current_account(client):
    headers = auth_headers(client)
    registered = client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=headers,
    )
    assert registered.status_code == 201

    login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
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
        json={"identifier": "missing@test.local", "password": "Correct-Horse-Battery-9"},
        headers=headers,
    )
    assert response.status_code == 401
    assert client.post("/api/auth/recover", json={}).status_code == 404


def _register(client, identifier="person@test.local", name="Xavier", password="Correct-Horse-Battery-9"):
    return client.post(
        "/api/auth/register",
        json={"name": name, "identifier": identifier, "password": password},
        headers=auth_headers(client),
    )


def _set_registration(client, **body):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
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
    assert status["open"] is False and status["message"] == "Nie chcemy Cię tutaj. Proszę, nawet nie próbuj.."

    blocked = _register(client, "new@test.local")
    assert blocked.status_code == 403
    assert blocked.json() == {"code": "registration_closed", "message": status["message"], "field_errors": {}}
    assert client.post("/api/auth/register", json={"name": "Xavier", "identifier": "x@test.local", "password": "Correct-Horse-Battery-9"}).status_code == 403

    existing = client.post(
        "/api/auth/login",
        json={"identifier": "existing@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert existing.status_code == 200
    new_login = client.post(
        "/api/auth/login",
        json={"identifier": "new@test.local", "password": "Correct-Horse-Battery-9"},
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

def test_register_response_shape_and_no_password(client):
    response = _register(client, "Anna.K@Test.local")
    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"id", "identifier", "name", "role"}
    assert body["identifier"] == "anna.k@test.local" and body["name"] == "Xavier" and body["role"] == "participant"
    assert "Correct-Horse" not in response.text


def test_register_validation_errors(client):
    assert _register(client, name="").status_code == 422
    assert _register(client, identifier="  ").status_code == 422
    assert _register(client, password="short").status_code == 422
    assert _register(client, password="x" * 73).status_code == 422
    assert _register(client, identifier="u" * 255).status_code == 422
    for bad in ("An3a", "123", "__", "Xav ier", "Xav-ier"):
        res = _register(client, name=bad)
        assert res.status_code == 422
        assert res.json()["code"] == "invalid_name"
        assert res.json()["message"] == "Imię może zawierać tylko litery"


def test_register_requires_real_email(client):
    for bad in ("anna_k", "anna@", "@test.local", "anna@test", "anna@@test.local", "an na@test.local", "anna..k@test.local", "anna@-test.local"):
        res = _register(client, identifier=bad)
        assert res.status_code == 422, bad
        assert res.json()["code"] == "invalid_email"
        assert res.json()["message"] == "Wpisz prawidłowy adres e-mail"


def test_name_in_use_rejects_case_insensitive_substrings(client):
    for name in ("Karol", "JOANNA", "Marek55", "Mateusz__51"):
        response = _register(client, identifier=f"{name.lower()}@test.local", name=name)
        assert response.status_code == 422
        assert response.json() == {
            "code": "name_in_use",
            "message": "To imię jest już w użyciu",
            "field_errors": {},
        }


def test_duplicate_name_and_username(client):
    assert _register(client, "anna_k@test.local").status_code == 201
    same_name = _register(client, "other@test.local", name="XAVIER")
    assert same_name.status_code == 409
    assert same_name.json()["code"] == "name_exists"
    assert same_name.json()["message"] == "To imię jest już zajęte"
    same_user = _register(client, "ANNA_K@TEST.LOCAL", name="Bella")
    assert same_user.status_code == 409
    assert same_user.json()["code"] == "identifier_exists"
    assert same_user.json()["message"] == "Ten adres e-mail jest już zarejestrowany"


def test_weak_password_rejected_and_ordering(client):
    weak = _register(client, "bella_k@test.local", name="Bella", password="password123")
    assert weak.status_code == 422
    assert weak.json()["code"] == "weak_password"
    assert weak.json()["message"] == "Podane hasło jest już używane"
    assert _register(client, "anna_k@test.local").status_code == 201
    # name duplicate is reported before a weak password
    assert _register(client, "x_k@test.local", name="Xavier", password="password123").json()["code"] == "name_exists"


def test_registration_then_login_and_wrong_password(client):
    assert _register(client, "anna_k@test.local").status_code == 201
    ok = client.post("/api/auth/login", json={"identifier": "anna_k@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    assert ok.status_code == 200
    bad = client.post("/api/auth/login", json={"identifier": "anna_k@test.local", "password": "Wrong-Horse-Battery-9"}, headers=auth_headers(client))
    missing = client.post("/api/auth/login", json={"identifier": "nobody@test.local", "password": "Wrong-Horse-Battery-9"}, headers=auth_headers(client))
    assert bad.status_code == missing.status_code == 401
    assert bad.json() == missing.json()
    assert bad.json()["message"] == "Nie możemy potwierdzić twojej tożsamości (invalid_credentials)."


def test_login_accepts_email_only(client):
    assert _register(client, "anna_k@test.local").status_code == 201
    ok = client.post("/api/auth/login", json={"identifier": "  ANNA_K@test.local ", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    assert ok.status_code == 200
    for bad in ("anna_k", "anna_k@test"):
        res = client.post("/api/auth/login", json={"identifier": bad, "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
        assert res.status_code == 401
        assert res.json()["code"] == "invalid_credentials"

from conftest import auth_headers


def test_participant_cannot_access_admin_and_admin_can_add_question(client):
    client.post("/api/auth/register", json={"identifier": "person@test.local", "password": "Password123!"}, headers=auth_headers(client))
    participant_login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    assert client.get("/api/admin/pages").status_code == 403

    client.post("/api/auth/logout", headers={"X-CSRF-Token": participant_login.cookies.get("survey_csrf")})
    admin_login = client.post("/api/auth/login", json={"identifier": "admin@test.local", "password": "Password123!"}, headers=auth_headers(client))
    assert admin_login.status_code == 200
    response = client.post(
        "/api/admin/questions",
        headers={"X-CSRF-Token": admin_login.cookies.get("survey_csrf")},
        json={
            "page_id": "page-2",
            "position": 1,
            "prompt": "New question",
            "response_format": {"kind": "text"},
            "required": True,
        },
    )
    assert response.status_code == 201


def test_admin_can_create_ordered_list_choose_question(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    response = client.post(
        "/api/admin/questions",
        headers={"X-CSRF-Token": login.cookies.get("survey_csrf")},
        json={
            "page_id": "page-2",
            "position": 1,
            "prompt": "Dinner preference",
            "response_format": {"kind": "list-choose", "options": [" Alpha ", "Beta"]},
            "required": False,
        },
    )
    assert response.status_code == 201
    assert response.json()["response_format"] == {"kind": "list-choose", "options": ["Alpha", "Beta"]}
    assert response.json()["required"] is False

    question_id = response.json()["id"]
    listed = client.get("/api/admin/questions")
    assert listed.status_code == 200
    assert listed.json()[-1]["response_format"] == {"kind": "list-choose", "options": ["Alpha", "Beta"]}
    updated = client.put(
        f"/api/admin/questions/{question_id}",
        headers={"X-CSRF-Token": login.cookies.get("survey_csrf")},
        json={
            "page_id": "page-2",
            "position": 1,
            "prompt": "Updated preference",
            "response_format": {"kind": "list-choose", "options": ["Beta", "Gamma"]},
            "required": True,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["response_format"] == {"kind": "list-choose", "options": ["Beta", "Gamma"]}
    assert updated.json()["required"] is True


def test_admin_rejects_ambiguous_list_choose_options(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Password123!"},
        headers=auth_headers(client),
    )
    response = client.post(
        "/api/admin/questions",
        headers={"X-CSRF-Token": login.cookies.get("survey_csrf")},
        json={
            "page_id": "page-2",
            "position": 1,
            "prompt": "Dinner preference",
            "response_format": {"kind": "list-choose", "options": ["Alpha", " alpha "]},
            "required": True,
        },
    )
    assert response.status_code == 422

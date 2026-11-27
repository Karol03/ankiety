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

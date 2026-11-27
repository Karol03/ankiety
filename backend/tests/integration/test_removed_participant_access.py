from conftest import auth_headers


def test_participant_role_is_denied_profile_and_removal(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "guest-role@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    participant_id = response.json()["id"]
    client.post(
        "/api/auth/login",
        json={"identifier": "guest-role@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert client.get(f"/api/admin/participants/{participant_id}").status_code == 403
    assert client.delete(f"/api/admin/participants/{participant_id}").status_code == 403

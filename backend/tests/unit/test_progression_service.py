from app.services.progression_service import current_progress
from conftest import auth_headers


def test_progression_starts_at_first_page(client):
    with client:
        client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
        login = client.post("/api/auth/login", json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
        account_id = login.json()["account"]["id"]
        assert current_progress(account_id)["page_id"] == "page-1"

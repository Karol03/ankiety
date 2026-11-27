import json
import uuid

from conftest import auth_headers
from test_participant_removal import admin_login, seed_participant

from app.db import connection
from app.services import participant_repository


def response_id_for(submission_id: str) -> str:
    with connection.get_connection() as db:
        return db.execute(
            "SELECT id FROM response_snapshots WHERE submission_id = ?", (submission_id,)
        ).fetchone()["id"]


def put(client, rid, headers, content="print('hi')"):
    return client.put(f"/api/admin/responses/{rid}/script", json={"content": content}, headers=headers)


def test_save_and_profile_script(client):
    participant_id, submission_id = seed_participant()
    rid = response_id_for(submission_id)
    headers = admin_login(client)
    code = "def f():\n    return '<b>x</b>'"
    response = put(client, rid, headers, code)
    assert response.status_code == 200
    assert response.json()["content"] == code
    profile = client.get(f"/api/admin/participants/{participant_id}").json()
    item = profile["responses"][0]
    assert item["response_id"] == rid
    assert item["script"]["content"] == code
    assert "script" not in json.dumps(client.get("/api/admin/participants").json())


def test_profile_script_null_without_script(client):
    participant_id, _ = seed_participant()
    admin_login(client)
    profile = client.get(f"/api/admin/participants/{participant_id}").json()
    assert profile["responses"][0]["script"] is None


def test_validation_and_not_found(client):
    _, submission_id = seed_participant()
    rid = response_id_for(submission_id)
    headers = admin_login(client)
    assert put(client, str(uuid.uuid4()), headers).status_code == 404
    assert put(client, rid, headers, "").status_code == 422
    assert put(client, rid, headers, "  \n").status_code == 422
    too_long = put(client, rid, headers, "a" * 5001)
    assert too_long.status_code == 422
    assert "5,000" in too_long.text


def test_access_control(client):
    _, submission_id = seed_participant()
    rid = response_id_for(submission_id)
    assert put(client, rid, auth_headers(client)).status_code in (401, 403)
    admin_login(client)
    assert client.put(f"/api/admin/responses/{rid}/script", json={"content": "x"}).status_code == 403
    assert client.delete(f"/api/admin/responses/{rid}/script").status_code == 403


def test_replace_and_delete(client):
    _, submission_id = seed_participant()
    rid = response_id_for(submission_id)
    headers = admin_login(client)
    first = put(client, rid, headers, "one").json()
    second = put(client, rid, headers, "two").json()
    assert second["content"] == "two"
    assert second["updated_at"] >= first["updated_at"]
    removed = client.delete(f"/api/admin/responses/{rid}/script", headers=headers)
    assert removed.status_code == 200
    assert removed.json() == {"response_id": rid, "removed": True}
    assert client.delete(f"/api/admin/responses/{rid}/script", headers=headers).status_code == 404
    assert client.delete(f"/api/admin/responses/{uuid.uuid4()}/script", headers=headers).status_code == 404


def test_participant_removal_deletes_scripts(client):
    participant_id, submission_id = seed_participant()
    rid = response_id_for(submission_id)
    headers = admin_login(client)
    assert put(client, rid, headers).status_code == 200
    participant_repository.remove(participant_id)
    with connection.get_connection() as db:
        assert db.execute(
            "SELECT COUNT(*) AS c FROM response_scripts WHERE response_id = ?", (rid,)
        ).fetchone()["c"] == 0

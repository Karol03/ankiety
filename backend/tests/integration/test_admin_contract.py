from conftest import auth_headers


def test_participant_cannot_access_admin_and_admin_can_add_question(client):
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    participant_login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert client.get("/api/admin/pages").status_code == 403

    client.post("/api/auth/logout", headers={"X-CSRF-Token": participant_login.cookies.get("survey_csrf")})
    admin_login = client.post("/api/auth/login", json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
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
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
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
    assert response.json()["response_format"] == {"kind": "list-choose", "options": ["Alpha", "Beta"], "searchable": True}
    assert response.json()["required"] is False

    question_id = response.json()["id"]
    listed = client.get("/api/admin/questions")
    assert listed.status_code == 200
    assert listed.json()[-1]["response_format"] == {"kind": "list-choose", "options": ["Alpha", "Beta"], "searchable": True}
    updated = client.put(
        f"/api/admin/questions/{question_id}",
        headers={"X-CSRF-Token": login.cookies.get("survey_csrf")},
        json={
            "page_id": "page-2",
            "position": 1,
            "prompt": "Updated preference",
            "response_format": {"kind": "list-choose", "options": ["Beta", "Gamma"], "searchable": False},
            "required": True,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["response_format"] == {"kind": "list-choose", "options": ["Beta", "Gamma"], "searchable": False}
    assert updated.json()["required"] is True


def test_admin_rejects_ambiguous_list_choose_options(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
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


def test_admin_rejects_list_choose_options_over_shared_limits(client):
    headers = _admin_csrf(client)
    body = {
        "page_id": "page-2",
        "position": 1,
        "prompt": "Large list",
        "response_format": {"kind": "list-choose", "options": ["x" * 257]},
        "required": True,
    }
    assert client.post("/api/admin/questions", headers=headers, json=body).status_code == 422

    body["response_format"] = {
        "kind": "list-choose",
        "options": [str(index) for index in range(10001)],
    }
    assert client.post("/api/admin/questions", headers=headers, json=body).status_code == 422


def test_admin_number_question_range_and_units_round_trip_and_validation(client):
    headers = _admin_csrf(client)
    body = {
        "page_id": "page-2",
        "position": 1,
        "prompt": "Weight",
        "response_format": {"kind": "number", "min": 30, "max": 250, "units": [" kg ", "lb"]},
        "required": False,
    }
    created = client.post("/api/admin/questions", headers=headers, json=body)
    assert created.status_code == 201
    fmt = created.json()["response_format"]
    assert (fmt["min"], fmt["max"], fmt["units"]) == (30, 250, ["kg", "lb"])
    assert client.get("/api/admin/questions").json()[-1]["response_format"] == fmt

    question_id = created.json()["id"]
    for bad in (
        {"kind": "number", "min": 10, "max": 5},
        {"kind": "number", "units": ["kg", "KG"]},
        {"kind": "number", "units": [" "]},
    ):
        assert client.post("/api/admin/questions", headers=headers, json={**body, "response_format": bad}).status_code == 422
        assert client.put(f"/api/admin/questions/{question_id}", headers=headers, json={**body, "response_format": bad}).status_code == 422
    assert client.post("/api/admin/questions", headers=headers, json={**body, "response_format": {"kind": "number"}}).status_code == 201


def _admin_csrf(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    return {"X-CSRF-Token": login.cookies.get("survey_csrf")}


def test_registration_requires_admin(client):
    assert client.get("/api/admin/registration").status_code == 401
    client.post("/api/auth/register", json={"name": "Xavier", "identifier": "p@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    login = client.post("/api/auth/login", json={"identifier": "p@test.local", "password": "Correct-Horse-Battery-9"}, headers=auth_headers(client))
    csrf = {"X-CSRF-Token": login.cookies.get("survey_csrf")}
    assert client.get("/api/admin/registration").status_code == 403
    assert client.put("/api/admin/registration", json={"enabled": False}, headers=csrf).status_code == 403
    assert client.get("/api/auth/registration-status").json()["open"] is True


def test_admin_registration_toggle_persists_and_validates(client):
    csrf = _admin_csrf(client)
    assert client.get("/api/admin/registration").json() == {"enabled": True, "open": True, "open_from": None, "open_until": None}
    assert client.put("/api/admin/registration", json={"enabled": False}).status_code == 403
    assert client.put("/api/admin/registration", json={"enabled": False, "duration_minutes": 5}, headers=csrf).status_code == 422
    assert client.put("/api/admin/registration", json={"enabled": True, "duration_minutes": 10081}, headers=csrf).status_code == 422
    assert client.put("/api/admin/registration", json={"enabled": True, "duration_minutes": 0}, headers=csrf).status_code == 422
    assert client.get("/api/admin/registration").json()["open"] is True

    closed = client.put("/api/admin/registration", json={"enabled": False}, headers=csrf)
    assert closed.status_code == 200
    assert closed.json() == {"enabled": False, "open": False, "open_from": None, "open_until": None}
    assert client.get("/api/admin/registration").json()["open"] is False

    timed = client.put("/api/admin/registration", json={"enabled": True, "duration_minutes": 30}, headers=csrf).json()
    assert timed["open"] is True and timed["open_until"]

    from datetime import UTC, datetime, timedelta

    start = datetime.now(UTC) + timedelta(days=1)
    scheduled = client.put(
        "/api/admin/registration",
        json={"enabled": True, "open_from": start.isoformat(), "open_until": (start + timedelta(hours=3)).isoformat()},
        headers=csrf,
    )
    assert scheduled.status_code == 200
    assert scheduled.json()["open"] is False and scheduled.json()["open_from"] and scheduled.json()["open_until"]
    assert client.get("/api/auth/registration-status").json()["open"] is False
    past = (datetime.now(UTC) - timedelta(hours=1)).isoformat()
    assert client.put("/api/admin/registration", json={"enabled": True, "open_until": past}, headers=csrf).status_code == 422
    assert client.put(
        "/api/admin/registration",
        json={"enabled": True, "open_from": (start + timedelta(hours=3)).isoformat(), "open_until": start.isoformat()},
        headers=csrf,
    ).status_code == 422
    assert client.put(
        "/api/admin/registration", json={"enabled": True, "duration_minutes": 5, "open_until": start.isoformat()}, headers=csrf
    ).status_code == 422
    assert client.put("/api/admin/registration", json={"enabled": True, "open_until": "2030-01-01T10:00:00"}, headers=csrf).status_code == 422


def _create_text_question(client, headers, prompt="Do usunięcia"):
    created = client.post(
        "/api/admin/questions",
        headers=headers,
        json={"page_id": "page-2", "position": 5, "prompt": prompt, "response_format": {"kind": "text"}, "required": False},
    )
    assert created.status_code == 201
    return created.json()["id"]


def test_admin_can_delete_question(client):
    headers = _admin_csrf(client)
    question_id = _create_text_question(client, headers)
    from app.db import connection

    with connection.get_connection() as db:
        page_revision = db.execute("SELECT revision FROM survey_pages WHERE id = 'page-2'").fetchone()[0]

    deleted = client.delete(f"/api/admin/questions/{question_id}", headers=headers)
    assert deleted.status_code == 204

    assert question_id not in [q["id"] for q in client.get("/api/admin/questions").json()]
    with connection.get_connection() as db:
        row = db.execute("SELECT active FROM survey_questions WHERE id = ?", (question_id,)).fetchone()
        assert row["active"] == 0  # kept for collected answers
        assert db.execute("SELECT revision FROM survey_pages WHERE id = 'page-2'").fetchone()[0] == page_revision + 1

    again = client.delete(f"/api/admin/questions/{question_id}", headers=headers)
    assert again.status_code == 404
    assert again.json()["message"] == "Pytanie ankiety nie istnieje"
    assert client.put(
        f"/api/admin/questions/{question_id}",
        headers=headers,
        json={"page_id": "page-2", "position": 5, "prompt": "x", "response_format": {"kind": "text"}, "required": False},
    ).status_code == 422


def test_delete_question_requires_admin_and_csrf(client):
    headers = _admin_csrf(client)
    question_id = _create_text_question(client, headers)
    assert client.delete(f"/api/admin/questions/{question_id}").status_code == 403
    client.post("/api/auth/logout", headers=headers)
    assert client.delete(f"/api/admin/questions/{question_id}", headers=headers).status_code == 401


def test_question_without_page_goes_to_first_page_and_keeps_placement_on_update(client):
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    headers = {"X-CSRF-Token": login.cookies.get("survey_csrf")}
    body = {"prompt": "No page", "response_format": {"kind": "text", "max_length": 100}, "required": True}
    created = client.post("/api/admin/questions", headers=headers, json=body)
    assert created.status_code == 201
    assert created.json()["page_id"] == "page-1"
    assert created.json()["position"] == 2
    question_id = created.json()["id"]

    updated = client.put(f"/api/admin/questions/{question_id}", headers=headers, json={**body, "prompt": "Renamed"})
    assert updated.status_code == 200
    assert updated.json()["page_id"] == "page-1"
    assert updated.json()["position"] == 2
    assert [q["prompt"] for q in client.get("/api/admin/questions").json()] == ["Name", "Renamed"]


def test_admin_saves_report_settings(client):
    assert client.get("/api/admin/report-settings").status_code in (401, 403)
    headers = _admin_csrf(client)
    assert client.get("/api/admin/report-settings").json() == {
        "instructions": "", "include_text_answers": False, "include_raw_data": True, "updated_at": None,
    }
    body = {"instructions": "  Skup się na menu i atmosferze.  ", "include_text_answers": True, "include_raw_data": False}
    assert client.put("/api/admin/report-settings", json=body).status_code == 403
    saved = client.put("/api/admin/report-settings", json=body, headers=headers).json()
    assert saved["instructions"] == "Skup się na menu i atmosferze."
    assert saved["include_text_answers"] is True and saved["include_raw_data"] is False and saved["updated_at"]
    at_limit = client.put("/api/admin/report-settings", json={**body, "instructions": "x" * 15000}, headers=headers)
    assert at_limit.status_code == 200
    too_long = client.put("/api/admin/report-settings", json={**body, "instructions": "x" * 15001}, headers=headers)
    assert too_long.status_code == 422

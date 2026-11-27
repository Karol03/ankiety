from conftest import auth_headers
from app.api.messages import localized_message
from app.services.pdf_service import render_html


def test_common_api_errors_are_localized_without_changing_codes(client):
    response = client.get("/api/admin/registration")
    assert response.status_code == 401
    assert response.json() == {
        "code": "authentication_required",
        "message": "Uwierzytelnienie jest wymagane",
        "field_errors": {},
    }


def test_validation_messages_are_localized_and_keep_field_errors(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "user", "password": "short"},
        headers=auth_headers(client),
    )
    assert response.status_code == 422
    assert response.json()["code"] == "validation_error"
    assert response.json()["message"] == "Walidacja żądania nie powiodła się"
    assert response.json()["field_errors"]["body.password"] == "Tekst musi mieć co najmniej 8 znaków"


def test_missing_api_route_uses_polish_fallback(client):
    response = client.get("/api/missing")
    assert response.status_code == 404
    assert response.json() == {
        "code": "not_found",
        "message": "Nie znaleziono",
        "field_errors": {},
    }


def test_authorization_and_submission_conflict_messages_are_polish(client):
    forbidden = client.get("/api/admin/participants")
    assert forbidden.status_code == 401
    assert forbidden.json()["message"] == "Uwierzytelnienie jest wymagane"

    client.post(
        "/api/auth/register",
        json={"name": "Xavier", "identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    login = client.post(
        "/api/auth/login",
        json={"identifier": "person@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    headers = {"X-CSRF-Token": login.cookies.get("survey_csrf")}
    payload = {"page_revision": 1, "idempotency_key": "same-key-123", "responses": [{"question_id": "question-1", "value": "Ada"}]}
    first = client.post("/api/survey/pages/page-1/submissions", json=payload, headers=headers)
    assert first.status_code == 201
    conflict = client.post(
        "/api/survey/pages/page-1/submissions",
        json={**payload, "responses": [{"question_id": "question-1", "value": "Ewa"}]},
        headers=headers,
    )
    assert conflict.status_code == 409
    assert conflict.json()["message"] == "Klucz idempotencji został użyty ponownie z innym ładunkiem"


def test_remaining_service_messages_and_pdf_labels_are_polish():
    assert localized_message("Participant data is temporarily unavailable") == (
        "Dane uczestników są tymczasowo niedostępne. Spróbuj ponownie"
    )
    assert localized_message("Response not found") == "Nie znaleziono odpowiedzi"
    assert localized_message("PDF renderer is unavailable") == "Generator PDF jest niedostępny"

    html = render_html(
        {
            "headline": {"invited_count": 1, "submission_count": 1, "completed_count": 1, "completion_rate": 1},
            "question_summaries": [],
            "extracted_at": "teraz",
        },
        {"title": "Raport", "introduction": "", "observations": []},
    )
    assert "Statystyki prywatnego wydarzenia" in html
    assert "Zaproszeni" in html
    assert "Wskaźnik ukończenia" in html

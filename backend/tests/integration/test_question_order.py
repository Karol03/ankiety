from conftest import auth_headers

from app.db.connection import get_connection, transaction


def _admin(client) -> dict[str, str]:
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    return {"X-CSRF-Token": login.cookies.get("survey_csrf")}


def _seed(*questions: tuple[str, str, int]) -> None:
    with transaction(immediate=True) as db:
        for qid, page_id, position in questions:
            db.execute(
                """INSERT INTO survey_questions (id, page_id, position, prompt, response_format, required, revision)
                   VALUES (?, ?, ?, ?, '{"kind":"text"}', 0, 1)""",
                (qid, page_id, position, qid),
            )


def _order(client) -> list[tuple[str, str, int]]:
    return [(q["id"], q["page_id"], q["position"]) for q in client.get("/api/admin/questions").json()]


def test_reorder_within_a_page(client):
    headers = _admin(client)
    _seed(("b", "page-1", 2), ("c", "page-1", 3))
    response = client.put("/api/admin/questions/order", headers=headers, json={"question_ids": ["c", "question-1", "b"]})
    assert response.status_code == 200
    assert [q["id"] for q in response.json()] == ["c", "question-1", "b"]
    assert _order(client) == [("c", "page-1", 1), ("question-1", "page-1", 2), ("b", "page-1", 3)]
    with get_connection() as db:
        assert db.execute("SELECT revision FROM survey_pages WHERE id = 'page-1'").fetchone()[0] == 2
        assert db.execute("SELECT revision FROM survey_pages WHERE id = 'page-2'").fetchone()[0] == 1


def test_moved_question_joins_page_of_its_new_neighbour(client):
    headers = _admin(client)
    _seed(("b", "page-1", 2), ("c", "page-2", 1), ("d", "page-2", 2))
    # d moves to the top: it joins page 1 rather than pulling page-1 questions to page 2.
    client.put("/api/admin/questions/order", headers=headers, json={"question_ids": ["d", "question-1", "b", "c"]})
    assert _order(client) == [("d", "page-1", 1), ("question-1", "page-1", 2), ("b", "page-1", 3), ("c", "page-2", 1)]
    # question-1 moves to the end: it joins page 2.
    client.put("/api/admin/questions/order", headers=headers, json={"question_ids": ["d", "b", "c", "question-1"]})
    assert _order(client) == [("d", "page-1", 1), ("b", "page-1", 2), ("c", "page-2", 1), ("question-1", "page-2", 2)]


def test_reorder_rejects_incomplete_or_duplicate_lists_and_requires_csrf(client):
    headers = _admin(client)
    _seed(("b", "page-1", 2))
    assert client.put("/api/admin/questions/order", headers=headers, json={"question_ids": ["b"]}).status_code == 422
    assert client.put("/api/admin/questions/order", headers=headers, json={"question_ids": ["b", "b", "question-1"]}).status_code == 422
    assert client.put("/api/admin/questions/order", json={"question_ids": ["b", "question-1"]}).status_code == 403
    assert _order(client) == [("question-1", "page-1", 1), ("b", "page-1", 2)]

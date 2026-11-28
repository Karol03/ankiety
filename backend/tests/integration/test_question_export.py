import io
import zipfile

from conftest import auth_headers

from app.db.connection import transaction


def _admin(client) -> None:
    login = client.post(
        "/api/auth/login",
        json={"identifier": "admin@test.local", "password": "Correct-Horse-Battery-9"},
        headers=auth_headers(client),
    )
    assert login.status_code == 200


def _seed_answers(count: int) -> None:
    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO survey_questions (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('q-weight', 'page-1', 2, 'Ile ważysz?', '{"kind":"number","units":["kg","lb"],"unit":"kg"}', 0, 1)"""
        )
        for n in range(count):
            db.execute(
                "INSERT INTO accounts (id, identifier, password_hash, role, created_at) VALUES (?, ?, 'x', 'participant', '2026-01-01')",
                (f"p{n}", f"p{n}@test.local"),
            )
            db.execute(
                """INSERT INTO page_submissions (id, participant_id, page_id, page_revision, idempotency_key, payload_hash, submitted_at)
                   VALUES (?, ?, 'page-1', 1, ?, 'h', ?)""",
                (f"s{n}", f"p{n}", f"k{n}", f"2026-01-01T00:00:{n:02d}"),
            )
            db.execute(
                """INSERT INTO response_snapshots (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
                   VALUES (?, ?, 'question-1', 1, 'p', ?)""",
                (f"r{n}", f"s{n}", f'"Odpowiedź {n + 1}\\ndruga linia"'),
            )
            if n < 2:
                db.execute(
                    """INSERT INTO response_snapshots (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
                       VALUES (?, ?, 'q-weight', 1, 'p', ?)""",
                    (f"w{n}", f"s{n}", '{"value": 70, "unit": "lb"}' if n else "65.5"),
                )


def test_export_requires_admin(client):
    assert client.get("/api/admin/questions/export").status_code in {401, 403}


def test_export_zips_one_markdown_file_per_question_with_answers_truncated_to_20(client):
    _seed_answers(25)
    _admin(client)
    response = client.get("/api/admin/questions/export")
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/zip"
    assert "attachment" in response.headers["content-disposition"]

    archive = zipfile.ZipFile(io.BytesIO(response.content))
    names = archive.namelist()
    assert len(names) == len(client.get("/api/admin/questions").json())
    assert names[0].startswith("01-") and names[1] == "02-ile-wazysz.md"

    first = archive.read(names[0]).decode("utf-8")
    assert "- **Liczba odpowiedzi:** 25" in first
    assert "1. Odpowiedź 1 druga linia" in first
    assert "20. Odpowiedź 20 druga linia" in first
    assert "Odpowiedź 21" not in first
    assert "… i 5 kolejnych odpowiedzi" in first

    weight = archive.read(names[1]).decode("utf-8")
    assert weight.startswith("# 2. Ile ważysz?")
    assert "- **Jednostki:** kg, lb" in weight
    assert "1. 65.5 kg" in weight and "2. 70 lb" in weight
    assert "kolejnych" not in weight

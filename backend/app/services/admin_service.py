from __future__ import annotations

import json
import sqlite3
import uuid

from app.db.connection import get_connection, transaction
from app.services.response_validation import validate_format


def list_pages() -> list[dict]:
    with get_connection() as db:
        rows = db.execute(
            "SELECT id, position, title, revision FROM survey_pages WHERE active = 1 ORDER BY position"
        ).fetchall()
    return [dict(row) for row in rows]


def create_question(data: dict) -> dict:
    if not data["prompt"].strip():
        raise ValueError("Prompt and response format are required")
    validate_format(data["response_format"])
    question_id = str(uuid.uuid4())
    try:
        with transaction(immediate=True) as db:
            page = db.execute(
                "SELECT id, revision FROM survey_pages WHERE id = ? AND active = 1",
                (data["page_id"],),
            ).fetchone()
            if not page:
                raise ValueError("Survey page does not exist")
            db.execute(
                """INSERT INTO survey_questions
                   (id, page_id, position, prompt, response_format, required, revision)
                   VALUES (?, ?, ?, ?, ?, ?, 1)""",
                (
                    question_id,
                    data["page_id"],
                    data["position"],
                    data["prompt"].strip(),
                    json.dumps(data["response_format"]),
                    int(data["required"]),
                ),
            )
            db.execute("UPDATE survey_pages SET revision = revision + 1 WHERE id = ?", (data["page_id"],))
    except sqlite3.IntegrityError as exc:
        raise ValueError("Question position is invalid or already used") from exc
    return {"id": question_id, **data}

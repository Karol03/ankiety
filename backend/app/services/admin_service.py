from __future__ import annotations

import json
import sqlite3
import uuid

from app.db.connection import get_connection, transaction
from app.services.question_script_service import normalize_script
from app.services.response_validation import validate_format


def list_pages() -> list[dict]:
    with get_connection() as db:
        rows = db.execute(
            "SELECT id, position, title, revision FROM survey_pages WHERE active = 1 ORDER BY position"
        ).fetchall()
    return [dict(row) for row in rows]


def list_questions(page_id: str | None = None) -> list[dict]:
    query = """SELECT q.id, q.page_id, q.position, q.prompt, q.response_format, q.required, q.revision, q.script
               FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
               WHERE q.active = 1"""
    parameters: tuple[str, ...] = ()
    if page_id:
        query += " AND q.page_id = ?"
        parameters = (page_id,)
    query += " ORDER BY p.position, q.position"
    with get_connection() as db:
        rows = db.execute(query, parameters).fetchall()
    return [
        {
            **dict(row),
            "response_format": json.loads(row["response_format"]),
            "required": bool(row["required"]),
        }
        for row in rows
    ]


def _default_page_id(db: sqlite3.Connection) -> str:
    page = db.execute(
        "SELECT id FROM survey_pages WHERE active = 1 ORDER BY position LIMIT 1"
    ).fetchone()
    if page:
        return page["id"]
    page_id = str(uuid.uuid4())
    position = db.execute("SELECT COALESCE(MAX(position), 0) + 1 FROM survey_pages").fetchone()[0]
    db.execute(
        "INSERT INTO survey_pages (id, position, title, revision) VALUES (?, ?, 'Ankieta', 1)",
        (page_id, position),
    )
    return page_id


def _next_position(db: sqlite3.Connection, page_id: str) -> int:
    return db.execute(
        "SELECT COALESCE(MAX(position), 0) + 1 FROM survey_questions WHERE page_id = ? AND active = 1",
        (page_id,),
    ).fetchone()[0]


def create_question(data: dict) -> dict:
    if not data["prompt"].strip():
        raise ValueError("Prompt and response format are required")
    validate_format(data["response_format"])
    data = {**data, "script": normalize_script(data.get("script"))}
    question_id = str(uuid.uuid4())
    try:
        with transaction(immediate=True) as db:
            data = {**data, "page_id": data.get("page_id") or _default_page_id(db)}
            if data.get("position") is None:
                data["position"] = _next_position(db, data["page_id"])
            page = db.execute(
                "SELECT id, revision FROM survey_pages WHERE id = ? AND active = 1",
                (data["page_id"],),
            ).fetchone()
            if not page:
                raise ValueError("Survey page does not exist")
            db.execute(
                """INSERT INTO survey_questions
                   (id, page_id, position, prompt, response_format, required, revision, script)
                   VALUES (?, ?, ?, ?, ?, ?, 1, ?)""",
                (
                    question_id,
                    data["page_id"],
                    data["position"],
                    data["prompt"].strip(),
                    json.dumps(data["response_format"]),
                    int(data["required"]),
                    data["script"],
                ),
            )
            db.execute("UPDATE survey_pages SET revision = revision + 1 WHERE id = ?", (data["page_id"],))
    except sqlite3.IntegrityError as exc:
        raise ValueError("Question position is invalid or already used") from exc
    return {"id": question_id, **data}


def update_question(question_id: str, data: dict) -> dict:
    if not data["prompt"].strip():
        raise ValueError("Prompt and response format are required")
    validate_format(data["response_format"])
    data = {**data, "script": normalize_script(data.get("script"))}
    with transaction(immediate=True) as db:
        current = db.execute(
            "SELECT page_id, position, revision FROM survey_questions WHERE id = ? AND active = 1",
            (question_id,),
        ).fetchone()
        if not current:
            raise ValueError("Survey question does not exist")
        data = {
            **data,
            "page_id": data.get("page_id") or current["page_id"],
            "position": data.get("position") or current["position"],
        }
        page = db.execute(
            "SELECT id FROM survey_pages WHERE id = ? AND active = 1",
            (data["page_id"],),
        ).fetchone()
        if not page:
            raise ValueError("Survey page does not exist")
        db.execute(
            """UPDATE survey_questions
               SET page_id = ?, position = ?, prompt = ?, response_format = ?,
                   required = ?, script = ?, revision = revision + 1
               WHERE id = ? AND active = 1""",
            (
                data["page_id"],
                data["position"],
                data["prompt"].strip(),
                json.dumps(data["response_format"]),
                int(data["required"]),
                data["script"],
                question_id,
            ),
        )
        db.execute("UPDATE survey_pages SET revision = revision + 1 WHERE id = ?", (current["page_id"],))
        if current["page_id"] != data["page_id"]:
            db.execute("UPDATE survey_pages SET revision = revision + 1 WHERE id = ?", (data["page_id"],))
        revision = current["revision"] + 1
    return {"id": question_id, **data, "revision": revision}


def delete_question(question_id: str) -> None:
    """Hide a question from the survey and admin lists.

    The row is kept (``active = 0``) so already collected answers and saved
    statistics snapshots that reference it stay intact.
    """
    with transaction(immediate=True) as db:
        current = db.execute(
            "SELECT page_id FROM survey_questions WHERE id = ? AND active = 1",
            (question_id,),
        ).fetchone()
        if not current:
            raise ValueError("Survey question does not exist")
        db.execute("UPDATE survey_questions SET active = 0 WHERE id = ?", (question_id,))
        # Participants with this page open must reload before submitting.
        db.execute("UPDATE survey_pages SET revision = revision + 1 WHERE id = ?", (current["page_id"],))
        # Drop the question from the statistics selection, otherwise the next
        # configuration save would fail with "unknown question".
        for row in db.execute(
            "SELECT id, selected_question_ids FROM statistics_configurations"
        ).fetchall():
            selected = json.loads(row["selected_question_ids"])
            if question_id in selected:
                db.execute(
                    """UPDATE statistics_configurations
                       SET selected_question_ids = ?, revision = revision + 1
                       WHERE id = ?""",
                    (json.dumps([qid for qid in selected if qid != question_id]), row["id"]),
                )

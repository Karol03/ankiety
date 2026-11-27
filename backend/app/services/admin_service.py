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


def reorder_questions(question_ids: list[str]) -> list[dict]:
    """Put every active question in the given order.

    The list must contain each active question exactly once. Questions keep
    their survey page where possible; a question moved among questions of
    another page joins the page of the question it now follows (or precedes,
    when it is first), so the survey shows them in exactly this order.
    """
    with transaction(immediate=True) as db:
        rows = db.execute(
            """SELECT q.id, q.page_id, p.position AS page_position
               FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
               WHERE q.active = 1"""
        ).fetchall()
        current = {row["id"]: row for row in rows}
        if len(question_ids) != len(set(question_ids)) or set(question_ids) != set(current):
            raise ValueError("Question order must list every question exactly once")

        placement = [(current[qid]["page_id"], current[qid]["page_position"]) for qid in question_ids]
        # Keep the largest group of questions whose pages are already in survey
        # order (longest non-decreasing run by page position); only the others
        # - normally just the moved question - change page.
        n = len(placement)
        best = [1] * n
        parent = [-1] * n
        for i in range(n):
            for j in range(i):
                if placement[j][1] <= placement[i][1] and best[j] + 1 > best[i]:
                    best[i], parent[i] = best[j] + 1, j
        kept: set[int] = set()
        index = max(range(n), key=lambda k: best[k]) if n else -1
        while index != -1:
            kept.add(index)
            index = parent[index]
        for i in range(n):
            if i in kept:
                continue
            if i > 0:
                placement[i] = placement[i - 1]
            else:
                placement[i] = placement[min(kept)]

        touched_pages: set[str] = set()
        positions: dict[str, int] = {}
        for qid, (page_id, _) in zip(question_ids, placement):
            positions[page_id] = positions.get(page_id, 0) + 1
            before = db.execute(
                "SELECT page_id, position FROM survey_questions WHERE id = ?", (qid,)
            ).fetchone()
            if (before["page_id"], before["position"]) != (page_id, positions[page_id]):
                touched_pages.update({before["page_id"], page_id})
                db.execute(
                    "UPDATE survey_questions SET page_id = ?, position = ? WHERE id = ?",
                    (page_id, positions[page_id], qid),
                )
        # Participants with a changed page open must reload before submitting.
        for page_id in touched_pages:
            db.execute("UPDATE survey_pages SET revision = revision + 1 WHERE id = ?", (page_id,))
    return list_questions()

from __future__ import annotations

import json
import sqlite3

from app.db.connection import get_connection


# A page is still to do when the participant has not submitted it, or when an
# administrator cleared some of its answers (the submission is "reopened") and
# an active question on it has no answer yet.
_PENDING_PAGE = """
    p.active = 1 AND (
      NOT EXISTS (
        SELECT 1 FROM page_submissions s WHERE s.participant_id = :participant AND s.page_id = p.id
      )
      OR EXISTS (
        SELECT 1 FROM page_submissions s
        JOIN survey_questions q ON q.page_id = p.id AND q.active = 1
        WHERE s.participant_id = :participant AND s.page_id = p.id AND s.reopened_at IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM response_snapshots rs WHERE rs.submission_id = s.id AND rs.question_id = q.id
          )
      )
    )"""


def current_progress(participant_id: str, db: sqlite3.Connection | None = None) -> dict:
    """Where the participant is in the survey. Pass ``db`` to read inside an
    open transaction (and see its uncommitted writes)."""
    connection = db or get_connection()
    try:
        row = connection.execute(
            f"""SELECT p.id, p.position, p.title, p.revision
                FROM survey_pages p
                WHERE {_PENDING_PAGE}
                ORDER BY p.position LIMIT 1""",
            {"participant": participant_id},
        ).fetchone()
        total = connection.execute("SELECT COUNT(*) AS count FROM survey_pages WHERE active = 1").fetchone()["count"]
    finally:
        if db is None:
            connection.close()
    if not row:
        return {"status": "completed", "total_pages": total}
    return {
        "status": "in_progress",
        "page_id": row["id"],
        "page_position": row["position"],
        "total_pages": total,
    }


def pending_questions(db: sqlite3.Connection, participant_id: str, page_id: str) -> tuple[sqlite3.Row | None, list[sqlite3.Row]]:
    """The participant's existing submission for the page (if reopened) and
    the active questions on it that still need an answer."""
    submission = db.execute(
        "SELECT * FROM page_submissions WHERE participant_id = ? AND page_id = ?",
        (participant_id, page_id),
    ).fetchone()
    questions = db.execute(
        "SELECT * FROM survey_questions WHERE page_id = ? AND active = 1 ORDER BY position",
        (page_id,),
    ).fetchall()
    if submission is not None:
        answered = {
            row["question_id"]
            for row in db.execute(
                "SELECT question_id FROM response_snapshots WHERE submission_id = ?", (submission["id"],)
            ).fetchall()
        }
        questions = [question for question in questions if question["id"] not in answered]
    return submission, questions


def page_for_participant(participant_id: str, page_id: str) -> dict:
    progress = current_progress(participant_id)
    if progress["status"] == "completed" or progress["page_id"] != page_id:
        raise ValueError("Page is not the participant's current page")
    with get_connection() as db:
        page = db.execute("SELECT * FROM survey_pages WHERE id = ?", (page_id,)).fetchone()
        _, questions = pending_questions(db, participant_id, page_id)
    return {
        "id": page["id"],
        "position": page["position"],
        "title": page["title"],
        "revision": page["revision"],
        "questions": [
            {
                "id": q["id"],
                "position": q["position"],
                "prompt": q["prompt"],
                "response_format": json.loads(q["response_format"]),
                "required": bool(q["required"]),
                "revision": q["revision"],
            }
            for q in questions
        ],
    }

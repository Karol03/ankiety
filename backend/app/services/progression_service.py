from __future__ import annotations

import json
import sqlite3

from app.db.connection import get_connection


# Participants answer one question at a time, in survey order (page position,
# then question position). Pages are only storage: an answer is kept on the
# participant's submission for the question's page. A question is answered
# once the participant has a response row for it.
_UNANSWERED = """
    q.active = 1 AND NOT EXISTS (
      SELECT 1 FROM response_snapshots rs
      JOIN page_submissions s ON s.id = rs.submission_id
      WHERE s.participant_id = :participant AND rs.question_id = q.id
    )"""


def current_progress(participant_id: str, db: sqlite3.Connection | None = None) -> dict:
    """Where the participant is in the survey. Pass ``db`` to read inside an
    open transaction (and see its uncommitted writes)."""
    connection = db or get_connection()
    try:
        row = connection.execute(
            f"""SELECT q.id AS question_id, p.id AS page_id, p.position AS page_position
                FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
                WHERE p.active = 1 AND {_UNANSWERED}
                ORDER BY p.position, q.position LIMIT 1""",
            {"participant": participant_id},
        ).fetchone()
        counts = connection.execute(
            f"""SELECT COUNT(*) AS total,
                       SUM(CASE WHEN {_UNANSWERED} THEN 0 ELSE 1 END) AS answered
                FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
                WHERE p.active = 1 AND q.active = 1""",
            {"participant": participant_id},
        ).fetchone()
        pages = connection.execute("SELECT COUNT(*) AS count FROM survey_pages WHERE active = 1").fetchone()["count"]
    finally:
        if db is None:
            connection.close()
    total, answered = counts["total"], counts["answered"] or 0
    progress = {"total_pages": pages, "total_questions": total, "answered_questions": answered}
    if not row:
        return {"status": "completed", **progress}
    return {
        "status": "in_progress",
        "page_id": row["page_id"],
        "page_position": row["page_position"],
        "question_id": row["question_id"],
        **progress,
    }


def pending_questions(db: sqlite3.Connection, participant_id: str, page_id: str) -> tuple[sqlite3.Row | None, list[sqlite3.Row]]:
    """The participant's submission for the page (if any) and the single
    question on it they have to answer next (empty when none is left)."""
    submission = db.execute(
        "SELECT * FROM page_submissions WHERE participant_id = ? AND page_id = ?",
        (participant_id, page_id),
    ).fetchone()
    question = db.execute(
        f"""SELECT q.* FROM survey_questions q
            WHERE q.page_id = :page AND {_UNANSWERED}
            ORDER BY q.position LIMIT 1""",
        {"page": page_id, "participant": participant_id},
    ).fetchone()
    return submission, [question] if question else []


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
        "question_number": progress["answered_questions"] + 1,
        "total_questions": progress["total_questions"],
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

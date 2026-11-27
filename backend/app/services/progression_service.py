from __future__ import annotations

import json

from app.db.connection import get_connection


def current_progress(participant_id: str) -> dict:
    with get_connection() as db:
        row = db.execute(
            """SELECT p.id, p.position, p.title, p.revision
               FROM survey_pages p
               WHERE p.active = 1 AND NOT EXISTS (
                 SELECT 1 FROM page_submissions s
                 WHERE s.participant_id = ? AND s.page_id = p.id
               )
               ORDER BY p.position LIMIT 1""",
            (participant_id,),
        ).fetchone()
        total = db.execute("SELECT COUNT(*) AS count FROM survey_pages WHERE active = 1").fetchone()["count"]
    if not row:
        return {"status": "completed", "total_pages": total}
    return {
        "status": "in_progress",
        "page_id": row["id"],
        "page_position": row["position"],
        "total_pages": total,
    }


def page_for_participant(participant_id: str, page_id: str) -> dict:
    progress = current_progress(participant_id)
    if progress["status"] == "completed" or progress["page_id"] != page_id:
        raise ValueError("Page is not the participant's current page")
    with get_connection() as db:
        page = db.execute("SELECT * FROM survey_pages WHERE id = ?", (page_id,)).fetchone()
        questions = db.execute(
            "SELECT * FROM survey_questions WHERE page_id = ? AND active = 1 ORDER BY position",
            (page_id,),
        ).fetchall()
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

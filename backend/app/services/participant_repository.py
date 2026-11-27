from __future__ import annotations

import json
import sqlite3
from datetime import UTC, datetime
from typing import Any

from app.db.connection import get_connection, transaction


def _now() -> str:
    return datetime.now(UTC).isoformat()


def list_active() -> tuple[list[sqlite3.Row], list[sqlite3.Row]]:
    with get_connection() as db:
        accounts = db.execute(
            """SELECT id, identifier, created_at
               FROM accounts
               WHERE role = 'participant' AND disabled_at IS NULL
               ORDER BY created_at, identifier"""
        ).fetchall()
        questions = db.execute(
            """SELECT id, prompt, revision
               FROM survey_questions
               WHERE active = 1
               ORDER BY page_id, position"""
        ).fetchall()
    return accounts, questions


def progress_rows(participant_ids: list[str]) -> list[sqlite3.Row]:
    if not participant_ids:
        return []
    placeholders = ",".join("?" for _ in participant_ids)
    with get_connection() as db:
        return db.execute(
            f"""SELECT ps.participant_id, rs.question_id,
                       rs.question_revision, rs.prompt_snapshot,
                       ps.submitted_at, rs.response_value
                FROM response_snapshots rs
                JOIN page_submissions ps ON ps.id = rs.submission_id
                JOIN accounts a ON a.id = ps.participant_id
                WHERE ps.participant_id IN ({placeholders})
                  AND a.role = 'participant' AND a.disabled_at IS NULL
                ORDER BY ps.submitted_at, rs.question_id""",
            participant_ids,
        ).fetchall()


def profile(participant_id: str) -> tuple[sqlite3.Row | None, list[sqlite3.Row]]:
    with get_connection() as db:
        account = db.execute(
            """SELECT id, identifier, disabled_at
               FROM accounts
               WHERE id = ? AND role = 'participant'""",
            (participant_id,),
        ).fetchone()
        if not account or account["disabled_at"] is not None:
            return account, []
        responses = db.execute(
            """SELECT rs.id AS response_id, rs.question_id, rs.question_revision,
                      rs.prompt_snapshot, rs.response_value, ps.submitted_at,
                      sr.status AS script_status, sr.output AS script_output,
                      sr.error AS script_error, sr.started_at AS script_started_at,
                      sr.finished_at AS script_finished_at
               FROM response_snapshots rs
               JOIN page_submissions ps ON ps.id = rs.submission_id
               LEFT JOIN script_runs sr ON sr.response_id = rs.id
               WHERE ps.participant_id = ?
               ORDER BY ps.submitted_at, rs.question_id""",
            (participant_id,),
        ).fetchall()
    return account, responses


def remove(participant_id: str) -> tuple[str, str, int]:
    with transaction(immediate=True) as db:
        account = db.execute(
            "SELECT id, disabled_at FROM accounts WHERE id = ? AND role = 'participant'",
            (participant_id,),
        ).fetchone()
        if not account:
            raise LookupError("Participant not found")
        if account["disabled_at"] is not None:
            return account["id"], "already_removed", 0
        response_count = db.execute(
            """SELECT COUNT(*) AS count
               FROM response_snapshots rs
               JOIN page_submissions ps ON ps.id = rs.submission_id
               WHERE ps.participant_id = ?""",
            (participant_id,),
        ).fetchone()["count"]
        db.execute(
            """DELETE FROM script_runs
               WHERE response_id IN (
                 SELECT rs.id FROM response_snapshots rs
                 JOIN page_submissions ps ON ps.id = rs.submission_id
                 WHERE ps.participant_id = ?
               )""",
            (participant_id,),
        )
        db.execute(
            """DELETE FROM response_snapshots
               WHERE submission_id IN (
                 SELECT id FROM page_submissions WHERE participant_id = ?
               )""",
            (participant_id,),
        )
        db.execute("DELETE FROM page_submissions WHERE participant_id = ?", (participant_id,))
        db.execute(
            "UPDATE sessions SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL",
            (_now(), participant_id),
        )
        db.execute("UPDATE accounts SET disabled_at = ? WHERE id = ?", (_now(), participant_id))
        db.execute(
            """UPDATE statistics_snapshots
               SET state = 'unavailable',
                   headline_json = ?,
                   question_summaries_json = '[]'""",
            (json.dumps({"event_context": "Current event"}),),
        )
    return participant_id, "removed", response_count


def decode_response(value: str) -> Any:
    return json.loads(value)

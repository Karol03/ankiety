from __future__ import annotations

import hashlib
import json
import sqlite3
import uuid
from datetime import UTC, datetime

from app.db.connection import transaction
from app.services.progression_service import current_progress, pending_questions
from app.services.response_validation import validate_response


def submit_page(participant_id: str, page_id: str, payload: dict) -> dict:
    payload_hash = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    with transaction(immediate=True) as db:
        account = db.execute(
            "SELECT disabled_at FROM accounts WHERE id = ? AND role = 'participant'",
            (participant_id,),
        ).fetchone()
        if not account or account["disabled_at"] is not None:
            raise ValueError("Participant access is no longer available")
        existing_key = db.execute(
            "SELECT * FROM page_submissions WHERE participant_id = ? AND idempotency_key = ?",
            (participant_id, payload["idempotency_key"]),
        ).fetchone()
        if existing_key:
            if existing_key["payload_hash"] != payload_hash:
                raise ValueError("Idempotency key was reused with a different payload")
            return _next_response(db, existing_key["id"], page_id, participant_id)
        progress = current_progress(participant_id, db)
        if progress["status"] == "completed" or progress["page_id"] != page_id:
            raise ValueError("Page is not the participant's current page")
        page = db.execute("SELECT * FROM survey_pages WHERE id = ?", (page_id,)).fetchone()
        if page["revision"] != payload["page_revision"]:
            raise ValueError("Survey page has changed; reload before submitting")
        existing, questions = pending_questions(db, participant_id, page_id)
        if len({item["question_id"] for item in payload["responses"]}) != len(payload["responses"]):
            raise ValueError("Response contains a duplicate question")
        responses = {item["question_id"]: item["value"] for item in payload["responses"]}
        question_ids = {question["id"] for question in questions}
        unknown = set(responses) - question_ids
        if unknown:
            raise ValueError("Response contains an unknown question")
        for question in questions:
            value = responses.get(question["id"])
            if question["required"] and (
                value is None or value == "" or (isinstance(value, str) and not value.strip())
            ):
                raise ValueError(f"Response required for question {question['id']}")
            if value is not None:
                validate_response(json.loads(question["response_format"]), value)
        if existing is not None:
            # Later questions of the same page: add the answer to the submission.
            submission_id = existing["id"]
            db.execute(
                """UPDATE page_submissions
                   SET page_revision = ?, idempotency_key = ?, payload_hash = ?,
                       submitted_at = ?, reopened_at = NULL
                   WHERE id = ?""",
                (page["revision"], payload["idempotency_key"], payload_hash, datetime.now(UTC).isoformat(), submission_id),
            )
        else:
            submission_id = str(uuid.uuid4())
            db.execute(
                """INSERT INTO page_submissions
                   (id, participant_id, page_id, page_revision, idempotency_key, payload_hash, submitted_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (
                    submission_id,
                    participant_id,
                    page_id,
                    page["revision"],
                    payload["idempotency_key"],
                    payload_hash,
                    datetime.now(UTC).isoformat(),
                ),
            )
        for question in questions:
            db.execute(
                """INSERT INTO response_snapshots
                   (id, submission_id, question_id, question_revision, prompt_snapshot, response_value)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    str(uuid.uuid4()),
                    submission_id,
                    question["id"],
                    question["revision"],
                    question["prompt"],
                    json.dumps(responses.get(question["id"])),
                ),
            )
        return _next_response(db, submission_id, page_id, participant_id)


def _next_response(db: sqlite3.Connection, submission_id: str, page_id: str, participant_id: str) -> dict:
    progress = current_progress(participant_id, db)
    return {
        "submission_id": submission_id,
        "submitted_page_id": page_id,
        "next": {"kind": "survey_page", "page_id": progress["page_id"]}
        if progress["status"] == "in_progress"
        else {"kind": "completed"},
    }

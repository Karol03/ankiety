from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import UTC, datetime
from typing import Any

from app.db.connection import get_connection
from app.models.statistics import StatisticsSnapshot
from app.services import statistics_repository

EVENT_KEY = "current"
EVENT_CONTEXT = "Current event"


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _configuration_id() -> str:
    """Snapshots reference a statistics configuration row; make sure it exists.

    Statistics always cover every active question, so the row carries no
    settings of its own any more.
    """
    row = statistics_repository.get_configuration(EVENT_KEY)
    if row:
        return row.id
    configuration_id = str(uuid.uuid4())
    statistics_repository.upsert_configuration(configuration_id, EVENT_KEY, [], {}, _now(), 1)
    return configuration_id


def _empty_snapshot() -> dict[str, Any]:
    return {
        "id": None,
        "state": "empty",
        "dataset_as_of": None,
        "extracted_at": None,
        "headline": {"event_context": EVENT_CONTEXT},
        "question_summaries": [],
    }


def _unavailable_snapshot() -> dict[str, Any]:
    return {
        "id": None,
        "state": "unavailable",
        "dataset_as_of": None,
        "extracted_at": None,
        "headline": {"event_context": EVENT_CONTEXT},
        "question_summaries": [],
    }


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _is_answered(value: Any) -> bool:
    return value is not None and not (isinstance(value, str) and not value.strip())


def _count(values: list[Any], labels: list[Any]) -> dict[str, int]:
    """Frequency per label, in label order, followed by any other answered
    value (e.g. an option removed after people had already chosen it)."""
    counts: dict[str, int] = {str(label): 0 for label in labels}
    for value in values:
        key = str(value)
        counts[key] = counts.get(key, 0) + 1
    return counts


def _summarize_question(
    question_id: str,
    prompt: str,
    revision: int,
    response_format: dict[str, Any],
    values: list[Any],
    submission_count: int,
) -> dict[str, Any]:
    kind = response_format["kind"]
    values = [value for value in values if _is_answered(value)]
    summary: dict[str, Any] = {
        "question_id": question_id,
        "question_revision": revision,
        "prompt": prompt,
        "kind": kind,
        "response_count": len(values),
        "missing_count": max(0, submission_count - len(values)),
    }
    if kind == "choice":
        summary["distribution"] = _count(values, response_format["options"])
    elif kind == "scale":
        summary["distribution"] = _count(values, list(range(response_format["min"], response_format["max"] + 1)))
    elif kind == "list-choose":
        # Only options picked at least once, most picked first.
        counts = _count(values, [])
        summary["distribution"] = dict(sorted(counts.items(), key=lambda item: (-item[1], item[0].casefold())))
    elif kind == "number":
        def aggregate(numbers: list[float]) -> dict[str, Any]:
            return {
                "count": len(numbers),
                "minimum": min(numbers) if numbers else None,
                "maximum": max(numbers) if numbers else None,
                "average": sum(numbers) / len(numbers) if numbers else None,
            }

        units = response_format.get("units") or []
        entries: list[dict[str, Any]] = []
        for value in values:
            if isinstance(value, dict) and _is_number(value.get("value")):
                entries.append({"value": value["value"], "unit": value.get("unit")})
            elif _is_number(value):
                entries.append({"value": value, "unit": response_format.get("unit")})
        summary["values"] = entries
        if len(units) >= 2:
            summary["units"] = units
            summary["by_unit"] = {
                unit: aggregate([float(e["value"]) for e in entries if e["unit"] == unit])
                for unit in units
            }
        else:
            summary["unit"] = response_format.get("unit")
            summary["numeric"] = aggregate([float(e["value"]) for e in entries])
    elif kind == "text":
        responses = [value for value in values if isinstance(value, str)]
        summary["responses"] = responses
        summary["text"] = {
            "count": len(responses),
            "max_length": response_format.get("max_length", 2000),
        }
    return summary


def calculate_snapshot() -> dict[str, Any]:
    try:
        configuration_id = _configuration_id()
    except sqlite3.Error:
        return _unavailable_snapshot()
    now = _now()
    try:
        with get_connection() as db:
            participant_count = db.execute(
                "SELECT COUNT(*) AS count FROM accounts WHERE role = 'participant' AND disabled_at IS NULL"
            ).fetchone()["count"]
            page_count = db.execute(
                "SELECT COUNT(*) AS count FROM survey_pages WHERE active = 1"
            ).fetchone()["count"]
            submission_rows = db.execute(
                """SELECT ps.participant_id, COUNT(DISTINCT ps.page_id) AS pages
                   FROM page_submissions ps
                   JOIN accounts a ON a.id = ps.participant_id
                   WHERE a.role = 'participant' AND a.disabled_at IS NULL
                   GROUP BY ps.participant_id"""
            ).fetchall()
            submission_count = len(submission_rows)
            # Completed = no active question left unanswered.
            completed_count = db.execute(
                """SELECT COUNT(*) AS count FROM accounts a
                   WHERE a.role = 'participant' AND a.disabled_at IS NULL
                     AND EXISTS (SELECT 1 FROM page_submissions ps WHERE ps.participant_id = a.id)
                     AND NOT EXISTS (
                       SELECT 1 FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
                       WHERE q.active = 1 AND p.active = 1 AND NOT EXISTS (
                         SELECT 1 FROM response_snapshots rs
                         JOIN page_submissions ps ON ps.id = rs.submission_id
                         WHERE ps.participant_id = a.id AND rs.question_id = q.id
                       )
                     )"""
            ).fetchone()["count"]
            # Every active question, in the order participants see them.
            questions = db.execute(
                """SELECT q.id, q.prompt, q.response_format, q.revision
                   FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
                   WHERE q.active = 1
                   ORDER BY p.position, q.position"""
            ).fetchall()
            response_rows = db.execute(
                """SELECT rs.question_id, rs.response_value, ps.submitted_at
                   FROM response_snapshots rs
                   JOIN page_submissions ps ON ps.id = rs.submission_id
                   JOIN accounts a ON a.id = ps.participant_id
                   JOIN survey_questions q ON q.id = rs.question_id
                   WHERE a.role = 'participant' AND a.disabled_at IS NULL AND q.active = 1
                   ORDER BY ps.submitted_at"""
            ).fetchall()
    except sqlite3.Error:
        return _unavailable_snapshot()

    # One summary per question: answers given to earlier revisions are counted
    # together with the current one, under the current prompt and format.
    values_by_question: dict[str, list[Any]] = {question["id"]: [] for question in questions}
    for row in response_rows:
        try:
            values_by_question.setdefault(row["question_id"], []).append(json.loads(row["response_value"]))
        except (TypeError, json.JSONDecodeError):
            continue

    summaries = [
        _summarize_question(
            question["id"],
            question["prompt"],
            question["revision"],
            json.loads(question["response_format"]),
            values_by_question[question["id"]],
            submission_count,
        )
        for question in questions
    ]

    state = "ready" if submission_count else "empty"
    headline = {
        "invited_count": participant_count,
        "submission_count": submission_count,
        "completed_count": completed_count,
        "incomplete_count": max(0, submission_count - completed_count),
        "completion_rate": (completed_count / participant_count) if participant_count else None,
        "refresh_context": now,
        "event_context": EVENT_CONTEXT,
    }
    snapshot_id = str(uuid.uuid4())
    statistics_repository.insert_snapshot(
        StatisticsSnapshot(
            id=snapshot_id,
            state=state,
            dataset_as_of=now,
            extracted_at=now,
            headline=headline,
            question_summaries=summaries,
        ),
        configuration_id,
    )
    return {
        "id": snapshot_id,
        "state": state,
        "dataset_as_of": now,
        "extracted_at": now,
        "headline": headline,
        "question_summaries": summaries,
    }


def latest_snapshot() -> dict[str, Any]:
    try:
        row = statistics_repository.fetch_latest_snapshot()
    except sqlite3.Error:
        return _unavailable_snapshot()
    if not row:
        return _empty_snapshot()
    return {
        "id": row.id,
        "state": row.state,
        "dataset_as_of": row.dataset_as_of,
        "extracted_at": row.extracted_at,
        "headline": row.headline,
        "question_summaries": row.question_summaries,
    }


def get_snapshot(snapshot_id: str) -> dict[str, Any]:
    row = statistics_repository.fetch_snapshot(snapshot_id)
    if not row:
        raise ValueError("Statistics snapshot does not exist")
    return {
        "id": row.id,
        "state": row.state,
        "dataset_as_of": row.dataset_as_of,
        "extracted_at": row.extracted_at,
        "headline": row.headline,
        "question_summaries": row.question_summaries,
    }

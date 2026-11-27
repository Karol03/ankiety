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


def get_configuration() -> dict[str, Any]:
    row = statistics_repository.get_configuration(EVENT_KEY)
    if not row:
        return {
            "id": "",
            "event_key": EVENT_KEY,
            "selected_question_ids": [],
            "compilation_rules": {},
            "updated_at": "",
            "revision": 0,
        }
    return {
        "id": row.id,
        "event_key": row.event_key,
        "selected_question_ids": row.selected_question_ids,
        "compilation_rules": row.compilation_rules,
        "updated_at": row.updated_at,
        "revision": row.revision,
    }


def save_configuration(data: dict[str, Any]) -> dict[str, Any]:
    selected = list(dict.fromkeys(data.get("selected_question_ids", [])))
    count = statistics_repository.validate_question_ids(selected)
    if count != len(selected):
        raise ValueError("Statistics configuration contains an unknown question")
    current = statistics_repository.get_configuration_revision(EVENT_KEY)
    expected = data.get("revision")
    if current and expected is not None and current.revision != expected:
        raise ValueError("Statistics configuration changed; reload before saving")
    now = _now()
    configuration_id = current.id if current else str(uuid.uuid4())
    revision = (current.revision + 1) if current else 1
    statistics_repository.upsert_configuration(
        configuration_id, EVENT_KEY, selected, data.get("compilation_rules", {}), now, revision
    )
    return get_configuration()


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


def _summarize_question(
    question_id: str,
    prompt: str,
    revision: int,
    response_format: dict[str, Any],
    values: list[Any],
    submission_count: int,
) -> dict[str, Any]:
    kind = response_format["kind"]
    summary: dict[str, Any] = {
        "question_id": question_id,
        "question_revision": revision,
        "prompt": prompt,
        "kind": kind,
        "response_count": len(values),
        "missing_count": max(0, submission_count - len(values)),
    }
    if kind in {"choice", "list-choose"}:
        summary["distribution"] = {
            option: sum(value == option for value in values)
            for option in response_format["options"]
        }
    elif kind == "scale":
        summary["distribution"] = {
            str(option): sum(value == option for value in values)
            for option in range(response_format["min"], response_format["max"] + 1)
        }
    elif kind == "number":
        def aggregate(numbers: list[float]) -> dict[str, Any]:
            return {
                "count": len(numbers),
                "minimum": min(numbers) if numbers else None,
                "maximum": max(numbers) if numbers else None,
                "average": sum(numbers) / len(numbers) if numbers else None,
            }

        def is_number(value: Any) -> bool:
            return isinstance(value, (int, float)) and not isinstance(value, bool)

        units = response_format.get("units") or []
        if len(units) >= 2:
            summary["units"] = units
            summary["by_unit"] = {
                unit: aggregate(
                    [
                        float(value["value"])
                        for value in values
                        if isinstance(value, dict)
                        and value.get("unit") == unit
                        and is_number(value.get("value"))
                    ]
                )
                for unit in units
            }
        else:
            summary["unit"] = response_format.get("unit")
            summary["numeric"] = aggregate(
                [float(value) for value in values if is_number(value)]
            )
    elif kind == "text":
        summary["text"] = {
            "count": len(values),
            "max_length": response_format.get("max_length", 2000),
        }
    return summary


def calculate_snapshot() -> dict[str, Any]:
    try:
        configuration = get_configuration()
    except sqlite3.Error:
        return _unavailable_snapshot()
    question_ids = configuration["selected_question_ids"]
    if not question_ids:
        return _empty_snapshot()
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
            completed_count = sum(row["pages"] >= page_count for row in submission_rows) if page_count else 0
            question_placeholders = ",".join("?" for _ in question_ids)
            questions = db.execute(
                f"""SELECT id, prompt, response_format, revision
                    FROM survey_questions WHERE active = 1 AND id IN ({question_placeholders})
                    ORDER BY position""",
                question_ids,
            ).fetchall()
            response_rows = db.execute(
                f"""SELECT rs.question_id, rs.question_revision, rs.response_value
                           , rs.prompt_snapshot
                    FROM response_snapshots rs
                    JOIN page_submissions ps ON ps.id = rs.submission_id
                    JOIN accounts a ON a.id = ps.participant_id
                    WHERE a.role = 'participant' AND a.disabled_at IS NULL
                      AND rs.question_id IN ({question_placeholders})""",
                question_ids,
            ).fetchall()
    except sqlite3.Error:
        return _unavailable_snapshot()

    by_question: dict[str, dict[int, dict[str, Any]]] = {
        question["id"]: {
            question["revision"]: {"prompt": question["prompt"], "values": []}
        }
        for question in questions
    }
    for row in response_rows:
        try:
            revisions = by_question.setdefault(row["question_id"], {})
            revision = row["question_revision"]
            revisions.setdefault(revision, {"prompt": row["prompt_snapshot"], "values": []})
            revisions[revision]["values"].append(json.loads(row["response_value"]))
        except (TypeError, json.JSONDecodeError):
            continue

    summaries: list[dict[str, Any]] = []
    for question in questions:
        response_format = json.loads(question["response_format"])
        for revision, revision_data in sorted(by_question[question["id"]].items()):
            values = revision_data["values"]
            summaries.append(
                _summarize_question(
                    question["id"],
                    revision_data["prompt"],
                    revision,
                    response_format,
                    values,
                    submission_count,
                )
            )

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
        configuration["id"],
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

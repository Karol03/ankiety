from __future__ import annotations

import json
import sqlite3
from typing import Any

from app.db.connection import get_connection, transaction
from app.models.statistics import (
    StatisticsConfiguration,
    StatisticsConfigurationRevision,
    StatisticsSnapshot,
)


def get_configuration(event_key: str) -> StatisticsConfiguration | None:
    with get_connection() as db:
        row = db.execute(
            """SELECT id, event_key, selected_question_ids, compilation_rules, updated_at, revision
               FROM statistics_configurations WHERE event_key = ?""",
            (event_key,),
        ).fetchone()
    if not row:
        return None
    return StatisticsConfiguration(
        id=row["id"],
        event_key=row["event_key"],
        selected_question_ids=json.loads(row["selected_question_ids"]),
        compilation_rules=json.loads(row["compilation_rules"]),
        updated_at=row["updated_at"],
        revision=row["revision"],
    )


def get_configuration_revision(event_key: str) -> StatisticsConfigurationRevision | None:
    with get_connection() as db:
        row = db.execute(
            "SELECT id, revision FROM statistics_configurations WHERE event_key = ?",
            (event_key,),
        ).fetchone()
    if not row:
        return None
    return StatisticsConfigurationRevision(id=row["id"], revision=row["revision"])


def validate_question_ids(question_ids: list[str]) -> int:
    placeholders = ",".join("?" for _ in question_ids) or "NULL"
    with get_connection() as db:
        return db.execute(
            f"SELECT COUNT(*) AS count FROM survey_questions "
            f"WHERE active = 1 AND id IN ({placeholders})",
            question_ids,
        ).fetchone()["count"]


def upsert_configuration(
    configuration_id: str,
    event_key: str,
    selected_question_ids: list[str],
    compilation_rules: dict[str, Any],
    timestamp: str,
    revision: int,
) -> None:
    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO statistics_configurations
               (id, event_key, selected_question_ids, compilation_rules, created_at, updated_at, revision)
               VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(event_key) DO UPDATE SET
               selected_question_ids = excluded.selected_question_ids,
               compilation_rules = excluded.compilation_rules,
               updated_at = excluded.updated_at,
               revision = excluded.revision""",
            (
                configuration_id,
                event_key,
                json.dumps(selected_question_ids),
                json.dumps(compilation_rules),
                timestamp,
                timestamp,
                revision,
            ),
        )


def insert_snapshot(snapshot: StatisticsSnapshot, configuration_id: str) -> None:
    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO statistics_snapshots
               (id, configuration_id, dataset_as_of, extracted_at, invited_count,
                submission_count, completed_count, incomplete_count, completion_rate,
                state, headline_json, question_summaries_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                snapshot.id,
                configuration_id,
                snapshot.dataset_as_of,
                snapshot.extracted_at,
                snapshot.headline["invited_count"],
                snapshot.headline["submission_count"],
                snapshot.headline["completed_count"],
                snapshot.headline["incomplete_count"],
                snapshot.headline["completion_rate"],
                snapshot.state,
                json.dumps(snapshot.headline),
                json.dumps(snapshot.question_summaries),
            ),
        )


def fetch_latest_snapshot() -> StatisticsSnapshot | None:
    with get_connection() as db:
        row = db.execute(
            """SELECT id, state, dataset_as_of, extracted_at, headline_json, question_summaries_json
               FROM statistics_snapshots ORDER BY extracted_at DESC LIMIT 1"""
        ).fetchone()
    return _snapshot_from_row(row)


def invalidate_snapshots() -> None:
    with transaction(immediate=True) as db:
        db.execute(
            """UPDATE statistics_snapshots
               SET state = 'unavailable',
                   headline_json = ?,
                   question_summaries_json = '[]'""",
            (json.dumps({"event_context": "Current event"}),),
        )


def fetch_snapshot(snapshot_id: str) -> StatisticsSnapshot | None:
    with get_connection() as db:
        row = db.execute(
            """SELECT id, state, dataset_as_of, extracted_at, headline_json, question_summaries_json
               FROM statistics_snapshots WHERE id = ?""",
            (snapshot_id,),
        ).fetchone()
    return _snapshot_from_row(row)


def _snapshot_from_row(row: sqlite3.Row | None) -> StatisticsSnapshot | None:
    if not row:
        return None
    return StatisticsSnapshot(
        id=row["id"],
        state=row["state"],
        dataset_as_of=row["dataset_as_of"],
        extracted_at=row["extracted_at"],
        headline=json.loads(row["headline_json"]),
        question_summaries=json.loads(row["question_summaries_json"]),
    )

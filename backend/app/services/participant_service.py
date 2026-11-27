from __future__ import annotations

import sqlite3
from datetime import UTC, datetime
from typing import Any, Literal, cast

from app.models.participants import (
    ParticipantProfile,
    ProfileResponse,
    QuestionProgress,
    RemovalResult,
)
from app.services import participant_repository


class ParticipantDataUnavailableError(RuntimeError):
    pass


def _refreshed_at() -> str:
    return datetime.now(UTC).isoformat()


def list_participants() -> dict[str, Any]:
    try:
        accounts, questions = participant_repository.list_active()
        ids = [row["id"] for row in accounts]
        rows = participant_repository.progress_rows(ids)
    except (ConnectionError, TimeoutError, sqlite3.Error) as exc:
        raise ParticipantDataUnavailableError("Participant data is temporarily unavailable") from exc
    answered: dict[str, dict[str, Any]] = {}
    for row in rows:
        answered.setdefault(row["participant_id"], {})[row["question_id"]] = row
    participants = []
    for account in accounts:
        question_progress = []
        for question in questions:
            record = answered.get(account["id"], {}).get(question["id"])
            is_answered = False
            submitted_at = None
            revision = question["revision"]
            if record:
                try:
                    value = participant_repository.decode_response(record["response_value"])
                    is_answered = value is not None and value != ""
                except (TypeError, ValueError):
                    is_answered = False
                submitted_at = record["submitted_at"]
                revision = record["question_revision"]
            question_progress.append(
                QuestionProgress(
                    question_id=question["id"],
                    prompt=question["prompt"],
                    answered=is_answered,
                    question_revision=revision,
                    submitted_at=submitted_at,
                )
            )
        participants.append(
            {
                "id": account["id"],
                "identifier": account["identifier"],
                "status": "active",
                "answered_count": sum(item.answered for item in question_progress),
                "question_count": len(question_progress),
                "questions": [item.__dict__ for item in question_progress],
            }
        )
    return {"participants": participants, "question_count": len(questions), "refreshed_at": _refreshed_at()}


def get_profile(participant_id: str) -> dict[str, Any]:
    try:
        account, rows = participant_repository.profile(participant_id)
    except (ConnectionError, TimeoutError, sqlite3.Error) as exc:
        raise ParticipantDataUnavailableError("Participant data is temporarily unavailable") from exc
    if not account or account["disabled_at"] is not None:
        raise LookupError("Participant is not available")
    responses = []
    for row in rows:
        try:
            value = participant_repository.decode_response(row["response_value"])
        except (TypeError, ValueError):
            continue
        if value is None or value == "":
            continue
        responses.append(
            ProfileResponse(
                response_id=row["response_id"],
                question_id=row["question_id"],
                question_revision=row["question_revision"],
                prompt=row["prompt_snapshot"],
                response=value,
                submitted_at=row["submitted_at"],
                script_run=(
                    {
                        "status": row["script_status"],
                        "output": row["script_output"],
                        "error": row["script_error"],
                        "started_at": row["script_started_at"],
                        "finished_at": row["script_finished_at"],
                    }
                    if row["script_status"] is not None
                    else None
                ),
            )
        )
    return ParticipantProfile(
        id=account["id"],
        identifier=account["identifier"],
        status="active",
        responses=tuple(responses),
    ).__dict__


def remove_participant(participant_id: str) -> dict[str, Any]:
    try:
        identifier, state, count = participant_repository.remove(participant_id)
    except LookupError as exc:
        raise ValueError(str(exc)) from exc
    return RemovalResult(
        id=identifier,
        status=cast(Literal["removed", "already_removed"], state),
        deleted_response_count=count,
    ).__dict__


def clear_participant_answers(participant_id: str, question_id: str | None = None) -> dict[str, Any]:
    try:
        count = participant_repository.clear_answers(participant_id, question_id)
    except LookupError as exc:
        raise ValueError(str(exc)) from exc
    return {"id": participant_id, "question_id": question_id, "cleared_response_count": count}

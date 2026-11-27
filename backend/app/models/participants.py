from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

ParticipantStatus = Literal["active", "removed"]


@dataclass(frozen=True)
class QuestionProgress:
    question_id: str
    prompt: str
    answered: bool
    question_revision: int
    submitted_at: str | None = None


@dataclass(frozen=True)
class Participant:
    id: str
    identifier: str
    status: ParticipantStatus
    created_at: str
    removed_at: str | None
    answered_count: int
    question_count: int
    questions: tuple[QuestionProgress, ...]


@dataclass(frozen=True)
class ProfileResponse:
    response_id: str
    question_id: str
    question_revision: int
    prompt: str
    response: Any
    submitted_at: str
    script_run: dict[str, str | None] | None = None


@dataclass(frozen=True)
class ParticipantProfile:
    id: str
    identifier: str
    status: ParticipantStatus
    responses: tuple[ProfileResponse, ...]


@dataclass(frozen=True)
class RemovalResult:
    id: str
    status: Literal["removed", "already_removed"]
    deleted_response_count: int

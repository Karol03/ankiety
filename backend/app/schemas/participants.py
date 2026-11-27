from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel


class QuestionProgressResponse(BaseModel):
    question_id: str
    prompt: str
    answered: bool
    question_revision: int
    submitted_at: str | None = None


class ParticipantResponse(BaseModel):
    id: str
    identifier: str
    status: Literal["active", "removed"]
    answered_count: int
    question_count: int
    questions: list[QuestionProgressResponse]


class ParticipantListResponse(BaseModel):
    participants: list[ParticipantResponse]
    question_count: int
    refreshed_at: str


class ProfileScript(BaseModel):
    content: str
    updated_at: str


class ProfileResponseItem(BaseModel):
    response_id: str
    question_id: str
    question_revision: int
    prompt: str
    response: Any
    submitted_at: str
    script: ProfileScript | None = None


class ParticipantProfileResponse(BaseModel):
    id: str
    identifier: str
    status: Literal["active", "removed"]
    responses: list[ProfileResponseItem]


class ParticipantRemovalResponse(BaseModel):
    id: str
    status: Literal["removed", "already_removed"]
    deleted_response_count: int

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class StatisticsConfigurationRequest(BaseModel):
    selected_question_ids: list[str] = Field(default_factory=list)
    compilation_rules: dict[str, Any] = Field(default_factory=dict)
    revision: int | None = Field(default=None, ge=1)


class StatisticsConfigurationResponse(StatisticsConfigurationRequest):
    id: str
    event_key: str
    revision: int
    updated_at: str


class StatisticsSnapshotResponse(BaseModel):
    id: str | None
    state: Literal["ready", "empty", "unavailable", "failed"]
    dataset_as_of: str | None
    extracted_at: str | None
    headline: dict[str, Any]
    question_summaries: list[dict[str, Any]]


class PresentationResponse(BaseModel):
    job_id: str
    state: Literal["ready", "failed"]
    download_url: str | None = None
    error: str | None = None

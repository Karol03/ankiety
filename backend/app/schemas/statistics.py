from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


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


class ReportSettings(BaseModel):
    instructions: str = Field(default="", max_length=15000)
    include_text_answers: bool = False
    include_raw_data: bool = True


class ReportSettingsResponse(ReportSettings):
    updated_at: str | None = None

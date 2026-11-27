from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class StatisticsConfiguration:
    id: str
    event_key: str
    selected_question_ids: list[str]
    compilation_rules: dict[str, Any]
    updated_at: str
    revision: int


@dataclass(frozen=True)
class StatisticsConfigurationRevision:
    id: str
    revision: int


@dataclass(frozen=True)
class StatisticsSnapshot:
    id: str
    state: str
    dataset_as_of: str | None
    extracted_at: str | None
    headline: dict[str, Any]
    question_summaries: list[dict[str, Any]]

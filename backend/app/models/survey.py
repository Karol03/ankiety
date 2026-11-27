from dataclasses import dataclass


@dataclass(frozen=True)
class SurveyPage:
    id: str
    position: int
    title: str
    revision: int
    active: bool


@dataclass(frozen=True)
class SurveyQuestion:
    id: str
    page_id: str
    position: int
    prompt: str
    response_format: dict
    required: bool
    active: bool
    revision: int

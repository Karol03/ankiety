from typing import Annotated, Literal, Union

from pydantic import BaseModel, Field


class ResponseInput(BaseModel):
    question_id: str
    value: object


class PageSubmissionRequest(BaseModel):
    page_revision: int
    idempotency_key: str = Field(min_length=8, max_length=128)
    responses: list[ResponseInput]


class TextResponseFormat(BaseModel):
    kind: Literal["text"]


class NumberResponseFormat(BaseModel):
    kind: Literal["number"]


class ChoiceResponseFormat(BaseModel):
    kind: Literal["choice"]
    options: list[str] = Field(min_length=1)


ResponseFormat = Annotated[
    Union[TextResponseFormat, NumberResponseFormat, ChoiceResponseFormat],
    Field(discriminator="kind"),
]


class QuestionResponse(BaseModel):
    id: str
    position: int
    prompt: str
    response_format: ResponseFormat
    required: bool
    revision: int


class SurveyPageResponse(BaseModel):
    id: str
    position: int
    title: str
    revision: int
    questions: list[QuestionResponse]


class NextDestination(BaseModel):
    kind: Literal["survey_page", "completed"]
    page_id: str | None = None


class PageSubmissionResponse(BaseModel):
    submission_id: str
    submitted_page_id: str
    next: NextDestination


class AdminPageResponse(BaseModel):
    id: str
    position: int
    title: str
    revision: int

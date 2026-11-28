from typing import Annotated, Literal

from pydantic import BaseModel, Field, model_validator

LIST_CHOOSE_MAX_OPTIONS = 10000
LIST_CHOOSE_MAX_OPTION_LENGTH = 256


class ResponseInput(BaseModel):
    question_id: str
    value: object


class PageSubmissionRequest(BaseModel):
    page_revision: int
    idempotency_key: str = Field(min_length=8, max_length=128)
    responses: list[ResponseInput]


class TextResponseFormat(BaseModel):
    kind: Literal["text"]
    max_length: int = Field(default=2000, gt=0, le=10000)


class NumberResponseFormat(BaseModel):
    kind: Literal["number"]
    unit: str | None = Field(default=None, max_length=64)
    units: list[str] | None = None
    min: float | None = Field(default=None, allow_inf_nan=False)
    max: float | None = Field(default=None, allow_inf_nan=False)

    @model_validator(mode="after")
    def normalize_unit(self) -> "NumberResponseFormat":
        if self.unit is not None:
            self.unit = self.unit.strip() or None
        if self.min is not None and self.max is not None and self.min > self.max:
            raise ValueError("Number minimum must not exceed maximum")
        if self.units is not None:
            normalized = [unit.strip() for unit in self.units]
            if (
                len(normalized) > 10
                or any(not unit or len(unit) > 64 for unit in normalized)
                or len({unit.casefold() for unit in normalized}) != len(normalized)
            ):
                raise ValueError(
                    "Number units must be unique, non-blank, at most 64 characters, max 10"
                )
            self.units = normalized or None
            if self.units:
                self.unit = self.units[0]
        return self


class ScaleResponseFormat(BaseModel):
    kind: Literal["scale"]
    min: int
    max: int
    min_label: str | None = Field(default=None, max_length=64)
    max_label: str | None = Field(default=None, max_length=64)

    @model_validator(mode="after")
    def validate_bounds(self) -> "ScaleResponseFormat":
        if self.min >= self.max:
            raise ValueError("Scale minimum must be less than maximum")
        self.min_label = self.min_label.strip() or None if self.min_label is not None else None
        self.max_label = self.max_label.strip() or None if self.max_label is not None else None
        return self


class ChoiceResponseFormat(BaseModel):
    kind: Literal["choice"]
    options: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def normalize_options(self) -> "ChoiceResponseFormat":
        normalized = [option.strip() for option in self.options]
        if any(not option for option in normalized):
            raise ValueError("Choice options cannot be blank")
        if len({option.casefold() for option in normalized}) != len(normalized):
            raise ValueError("Choice options must be unique")
        self.options = normalized
        return self


class ListChooseResponseFormat(BaseModel):
    kind: Literal["list-choose"]
    options: list[str] = Field(min_length=1, max_length=LIST_CHOOSE_MAX_OPTIONS)
    # Show the search field above the options (questions saved before this
    # setting existed have no key and keep the search field).
    searchable: bool = True

    @model_validator(mode="after")
    def normalize_options(self) -> "ListChooseResponseFormat":
        normalized = [option.strip() for option in self.options]
        if any(not option for option in normalized):
            raise ValueError("List-choose options cannot be blank")
        if any(len(option) > LIST_CHOOSE_MAX_OPTION_LENGTH for option in normalized):
            raise ValueError("List-choose options must be at most 256 characters")
        if len({option.casefold() for option in normalized}) != len(normalized):
            raise ValueError("List-choose options must be unique")
        self.options = normalized
        return self


ResponseFormat = Annotated[
    TextResponseFormat | NumberResponseFormat | ScaleResponseFormat | ChoiceResponseFormat | ListChooseResponseFormat,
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
    # One question per screen: ``questions`` holds just the current question.
    question_number: int | None = None
    total_questions: int | None = None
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

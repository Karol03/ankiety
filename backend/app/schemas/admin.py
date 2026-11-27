from typing import Any

from pydantic import BaseModel, Field
from app.schemas.survey import ResponseFormat


class QuestionCreate(BaseModel):
    # Pages are no longer managed in the admin UI: when omitted, a new question
    # goes to the first survey page and an edited question stays where it is.
    page_id: str | None = None
    position: int | None = Field(default=None, gt=0)
    prompt: str = Field(min_length=1)
    response_format: ResponseFormat
    required: bool = False
    # Python run for every answer to this question, with the answer bound to
    # the variable ``answer``. Blank or missing means no script.
    script: str | None = Field(default=None, max_length=5000)


class QuestionOrder(BaseModel):
    question_ids: list[str]

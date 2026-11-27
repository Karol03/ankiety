from typing import Any

from pydantic import BaseModel, Field
from app.schemas.survey import ResponseFormat


class QuestionCreate(BaseModel):
    page_id: str
    position: int = Field(gt=0)
    prompt: str = Field(min_length=1)
    response_format: ResponseFormat
    required: bool = False

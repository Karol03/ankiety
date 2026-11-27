from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

MAX_SCRIPT_LENGTH = 5000


class ResponseScriptIn(BaseModel):
    content: str = Field(description="Verbatim script text, 1-5,000 characters")

    @field_validator("content")
    @classmethod
    def valid_content(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Script must not be empty or whitespace-only")
        if len(value) > MAX_SCRIPT_LENGTH:
            raise ValueError("Script must be at most 5,000 characters")
        return value


class ResponseScriptOut(BaseModel):
    response_id: str
    content: str
    updated_at: str


class ResponseScriptRemoved(BaseModel):
    response_id: str
    removed: Literal[True]

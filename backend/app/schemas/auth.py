from pydantic import BaseModel, Field, field_validator


class Credentials(BaseModel):
    identifier: str
    password: str = Field(min_length=8)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    identifier: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name", "identifier")
    @classmethod
    def not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be empty")
        return value


class AccountResponse(BaseModel):
    id: str
    identifier: str
    role: str
    name: str | None = None


class ProgressResponse(BaseModel):
    status: str
    page_id: str | None = None
    page_position: int | None = None
    question_id: str | None = None
    total_pages: int
    total_questions: int | None = None
    answered_questions: int | None = None


class AuthResponse(BaseModel):
    account: AccountResponse
    next: ProgressResponse | None = None



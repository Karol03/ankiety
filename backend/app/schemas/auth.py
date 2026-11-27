from pydantic import BaseModel, Field


class Credentials(BaseModel):
    identifier: str
    password: str = Field(min_length=8)


class AccountResponse(BaseModel):
    id: str
    identifier: str
    role: str


class ProgressResponse(BaseModel):
    status: str
    page_id: str | None = None
    page_position: int | None = None
    total_pages: int


class AuthResponse(BaseModel):
    account: AccountResponse
    next: ProgressResponse | None = None



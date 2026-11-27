

from pydantic import AwareDatetime, BaseModel, Field, model_validator


class RegistrationUpdateRequest(BaseModel):
    enabled: bool
    # Open now for this many minutes...
    duration_minutes: int | None = Field(default=None, ge=1, le=10080)
    # ...or open at open_from (default: now) and close at open_until (default: never).
    open_from: AwareDatetime | None = None
    open_until: AwareDatetime | None = None

    @model_validator(mode="after")
    def consistent_options(self) -> "RegistrationUpdateRequest":
        if not self.enabled and (self.duration_minutes is not None or self.open_from or self.open_until):
            raise ValueError("duration_minutes is only allowed when enabled is true")
        if self.duration_minutes is not None and (self.open_from or self.open_until):
            raise ValueError("Choose either a duration or a date range for registration")
        return self


class AdminRegistrationResponse(BaseModel):
    enabled: bool
    open: bool
    open_from: str | None = None
    open_until: str | None = None


class RegistrationStatusResponse(BaseModel):
    open: bool
    open_until: str | None = None
    message: str | None = None




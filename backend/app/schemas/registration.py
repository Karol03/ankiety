from pydantic import BaseModel, Field, model_validator


class RegistrationUpdateRequest(BaseModel):
    enabled: bool
    duration_minutes: int | None = Field(default=None, ge=1, le=10080)

    @model_validator(mode="after")
    def duration_only_when_enabling(self) -> "RegistrationUpdateRequest":
        if not self.enabled and self.duration_minutes is not None:
            raise ValueError("duration_minutes is only allowed when enabled is true")
        return self


class AdminRegistrationResponse(BaseModel):
    enabled: bool
    open: bool
    open_until: str | None = None


class RegistrationStatusResponse(BaseModel):
    open: bool
    open_until: str | None = None
    message: str | None = None

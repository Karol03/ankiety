from dataclasses import dataclass


@dataclass(frozen=True)
class Account:
    id: str
    identifier: str
    role: str
    created_at: str
    disabled_at: str | None = None


@dataclass(frozen=True)
class Session:
    id: str
    account_id: str
    expires_at: str
    created_at: str
    revoked_at: str | None
    csrf_token: str

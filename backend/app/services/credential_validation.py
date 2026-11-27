from __future__ import annotations

import re
from pathlib import Path

from zxcvbn import zxcvbn

from app.api.errors import APIError
from app.api.messages import INVALID_EMAIL, INVALID_NAME, NAME_IN_USE, WEAK_PASSWORD

INVALID_NAME_MESSAGE = INVALID_NAME
WEAK_PASSWORD_MESSAGE = WEAK_PASSWORD
MAX_NAME_LENGTH = 100
MAX_EMAIL_LENGTH = 254
_LETTERS_ONLY = re.compile(r"^[^\W\d_]+$")
# Keep in sync with EMAIL_PATTERN in frontend/src/pages/auth/RegisterPage.tsx.
_EMAIL = re.compile(
    r"^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*"
    r"@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$"
)
_NAME_INDEX_PATH = Path(__file__).resolve().parents[1] / "data" / "polish_first_names.txt"
_names: frozenset[str] | None = None


def _get_names() -> frozenset[str]:
    global _names
    if _names is None:
        _names = frozenset(
            line.strip().casefold()
            for line in _NAME_INDEX_PATH.read_text(encoding="utf-8").splitlines()
            if line.strip()
        )
    return _names


def validate_name(name: str) -> str:
    cleaned = name.strip()
    lowered = cleaned.casefold()
    if any(first_name in lowered for first_name in _get_names()):
        raise APIError(422, "name_in_use", NAME_IN_USE)
    if len(cleaned) > MAX_NAME_LENGTH or not _LETTERS_ONLY.match(cleaned):
        raise APIError(422, "invalid_name", INVALID_NAME_MESSAGE)
    return cleaned


def is_valid_email(email: str) -> bool:
    cleaned = email.strip()
    return len(cleaned) <= MAX_EMAIL_LENGTH and _EMAIL.fullmatch(cleaned) is not None


def validate_email(email: str) -> str:
    if not is_valid_email(email):
        raise APIError(422, "invalid_email", INVALID_EMAIL)
    return email.strip()


def validate_password_strength(password: str, name: str, username: str) -> None:
    score = zxcvbn(password, user_inputs=[name, username])["score"]
    if score < 2:
        raise APIError(422, "weak_password", WEAK_PASSWORD_MESSAGE)

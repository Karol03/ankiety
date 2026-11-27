from __future__ import annotations

import re
from typing import Any

from zxcvbn import zxcvbn

from app.api.errors import APIError

INVALID_NAME_MESSAGE = "Please enter a valid name"
WEAK_PASSWORD_MESSAGE = "The provided password is already in use"
MAX_NAME_LENGTH = 100
_LETTERS_ONLY = re.compile(r"^[^\W\d_]+$")
_dataset: Any = None


def _get_name_dataset() -> Any:
    global _dataset
    if _dataset is None:
        from names_dataset import NameDataset

        _dataset = NameDataset()
    return _dataset


def validate_name(name: str) -> str:
    cleaned = name.strip()
    if len(cleaned) > MAX_NAME_LENGTH or not _LETTERS_ONLY.match(cleaned):
        raise APIError(422, "invalid_name", INVALID_NAME_MESSAGE)
    found = _get_name_dataset().search(cleaned.title()) or {}
    if not (found.get("first_name") or found.get("last_name")):
        raise APIError(422, "invalid_name", INVALID_NAME_MESSAGE)
    return cleaned


def validate_password_strength(password: str, name: str, username: str) -> None:
    score = zxcvbn(password, user_inputs=[name, username])["score"]
    if score < 2:
        raise APIError(422, "weak_password", WEAK_PASSWORD_MESSAGE)

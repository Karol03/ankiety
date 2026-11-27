from __future__ import annotations

import gzip
import re
from pathlib import Path
from typing import Any

from zxcvbn import zxcvbn

from app.api.errors import APIError
from app.api.messages import INVALID_NAME, WEAK_PASSWORD

INVALID_NAME_MESSAGE = INVALID_NAME
WEAK_PASSWORD_MESSAGE = WEAK_PASSWORD
MAX_NAME_LENGTH = 100
_LETTERS_ONLY = re.compile(r"^[^\W\d_]+$")
_dataset: Any = None
_NAME_INDEX_PATH = Path(__file__).resolve().parents[1] / "data" / "name_index.txt.gz"


class _CompactNameDataset:
    def __init__(self, path: Path):
        with gzip.open(path, "rt", encoding="utf-8") as names_file:
            self._names = frozenset(line.strip() for line in names_file if line.strip())

    def search(self, name: str) -> dict[str, dict[str, int] | None]:
        if name.casefold() not in self._names:
            return {"first_name": None, "last_name": None}
        return {"first_name": {"rank": 1}, "last_name": None}


def _get_name_dataset() -> Any:
    global _dataset
    if _dataset is None:
        if _NAME_INDEX_PATH.is_file():
            _dataset = _CompactNameDataset(_NAME_INDEX_PATH)
        else:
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

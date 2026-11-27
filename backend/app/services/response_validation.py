from __future__ import annotations

from typing import Any


SUPPORTED_FORMATS = {"text", "number", "choice"}


def validate_format(response_format: dict[str, Any]) -> None:
    kind = response_format.get("kind")
    if kind not in SUPPORTED_FORMATS:
        raise ValueError(f"Unsupported response format: {kind}")
    if kind == "choice" and not response_format.get("options"):
        raise ValueError("Choice questions require options")


def validate_response(response_format: dict[str, Any], value: Any) -> None:
    validate_format(response_format)
    kind = response_format["kind"]
    if kind == "text" and not isinstance(value, str):
        raise ValueError("Response must be text")
    if kind == "number" and (isinstance(value, bool) or not isinstance(value, (int, float))):
        raise ValueError("Response must be a number")
    if kind == "choice" and value not in response_format["options"]:
        raise ValueError("Response is not one of the configured choices")

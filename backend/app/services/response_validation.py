from __future__ import annotations

from typing import Any


SUPPORTED_FORMATS = {"text", "number", "scale", "choice"}


def validate_format(response_format: dict[str, Any]) -> None:
    kind = response_format.get("kind")
    if kind not in SUPPORTED_FORMATS:
        raise ValueError(f"Unsupported response format: {kind}")
    if kind == "text":
        max_length = response_format.get("max_length", 2000)
        if not isinstance(max_length, int) or isinstance(max_length, bool) or not 0 < max_length <= 10000:
            raise ValueError("Text questions require a character limit between 1 and 10000")
    if kind == "number":
        unit = response_format.get("unit")
        if unit is not None and (not isinstance(unit, str) or len(unit.strip()) > 64):
            raise ValueError("Number units must be at most 64 characters")
    if kind == "scale":
        minimum = response_format.get("min")
        maximum = response_format.get("max")
        if not isinstance(minimum, int) or not isinstance(maximum, int) or minimum >= maximum:
            raise ValueError("Scale minimum must be less than maximum")
    if kind == "choice" and not response_format.get("options"):
        raise ValueError("Choice questions require options")


def validate_response(response_format: dict[str, Any], value: Any) -> None:
    validate_format(response_format)
    kind = response_format["kind"]
    if kind == "text":
        if not isinstance(value, str):
            raise ValueError("Response must be text")
        if len(value) > response_format.get("max_length", 2000):
            raise ValueError("Response exceeds the configured character limit")
    if kind == "number" and (isinstance(value, bool) or not isinstance(value, (int, float))):
        raise ValueError("Response must be a number")
    if kind == "choice" and value not in response_format["options"]:
        raise ValueError("Response is not one of the configured choices")
    if kind == "scale":
        if isinstance(value, bool) or not isinstance(value, int):
            raise ValueError("Response must be a whole number on the configured scale")
        if not response_format["min"] <= value <= response_format["max"]:
            raise ValueError("Response is outside the configured scale")

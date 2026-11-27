from __future__ import annotations

import math
from typing import Any

from app.schemas.survey import LIST_CHOOSE_MAX_OPTION_LENGTH, LIST_CHOOSE_MAX_OPTIONS

SUPPORTED_FORMATS = {"text", "number", "scale", "choice", "list-choose"}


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
        units_error = "Number units must be unique, non-blank, at most 64 characters, max 10"
        units = response_format.get("units")
        if units is not None:
            if not isinstance(units, list) or len(units) > 10:
                raise ValueError(units_error)
            normalized_units = [u.strip() if isinstance(u, str) else "" for u in units]
            if (
                any(not u or len(u) > 64 for u in normalized_units)
                or len({u.casefold() for u in normalized_units}) != len(normalized_units)
            ):
                raise ValueError(units_error)
            response_format["units"] = normalized_units or None
            if normalized_units:
                response_format["unit"] = normalized_units[0]
        bounds = []
        for key in ("min", "max"):
            bound = response_format.get(key)
            if bound is not None and not _is_finite_number(bound):
                raise ValueError(f"Number {'minimum' if key == 'min' else 'maximum'} must be a finite number")
            bounds.append(bound)
        if bounds[0] is not None and bounds[1] is not None and bounds[0] > bounds[1]:
            raise ValueError("Number minimum must not exceed maximum")
    if kind == "scale":
        minimum = response_format.get("min")
        maximum = response_format.get("max")
        if not isinstance(minimum, int) or not isinstance(maximum, int) or minimum >= maximum:
            raise ValueError("Scale minimum must be less than maximum")
    if kind in {"choice", "list-choose"}:
        options = response_format.get("options")
        if not isinstance(options, list) or not options:
            raise ValueError(f"{kind} questions require options")
        if any(not isinstance(option, str) or not option.strip() for option in options):
            raise ValueError(f"{kind} options cannot be blank")
        normalized = [option.strip() for option in options]
        if kind == "list-choose" and len(normalized) > LIST_CHOOSE_MAX_OPTIONS:
            raise ValueError("List-choose options must contain at most 10000 options")
        if kind == "list-choose" and any(len(option) > LIST_CHOOSE_MAX_OPTION_LENGTH for option in normalized):
            raise ValueError("List-choose options must be at most 256 characters")
        if len({option.casefold() for option in normalized}) != len(normalized):
            raise ValueError(f"{kind} options must be unique")
        response_format["options"] = normalized


def _is_finite_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _format_bound(value: float) -> str:
    return str(int(value)) if float(value).is_integer() else str(value)


def _validate_number_response(response_format: dict[str, Any], value: Any) -> None:
    units = response_format.get("units") or []
    unit = response_format.get("unit")
    number = value
    if len(units) >= 2:
        if not isinstance(value, dict):
            raise ValueError("Response unit is not one of the configured units")
        number = value.get("value")
        unit = value.get("unit")
        if not _is_finite_number(number):
            raise ValueError("Response must be a number")
        if unit not in units:
            raise ValueError("Response unit is not one of the configured units")
    elif not _is_finite_number(number):
        raise ValueError("Response must be a number")
    minimum = response_format.get("min")
    maximum = response_format.get("max")
    if (minimum is not None and number < minimum) or (maximum is not None and number > maximum):
        if minimum is not None and maximum is not None:
            allowed = f"between {_format_bound(minimum)} and {_format_bound(maximum)}"
        elif minimum is not None:
            allowed = f"at least {_format_bound(minimum)}"
        elif maximum is not None:
            allowed = f"at most {_format_bound(maximum)}"
        else:
            allowed = "within the allowed range"
        suffix = f" {unit}" if unit else ""
        raise ValueError(f"Response must be {allowed}{suffix}")


def validate_response(response_format: dict[str, Any], value: Any) -> None:
    validate_format(response_format)
    kind = response_format["kind"]
    if kind == "text":
        if not isinstance(value, str):
            raise ValueError("Response must be text")
        if len(value) > response_format.get("max_length", 2000):
            raise ValueError("Response exceeds the configured character limit")
    if kind == "number":
        _validate_number_response(response_format, value)
    if kind == "list-choose" and not isinstance(value, str):
        raise ValueError("Response must be one configured list option")
    if kind in {"choice", "list-choose"} and value not in response_format["options"]:
        raise ValueError("Response is not one of the configured choices")
    if kind == "scale":
        if isinstance(value, bool) or not isinstance(value, int):
            raise ValueError("Response must be a whole number on the configured scale")
        if not response_format["min"] <= value <= response_format["max"]:
            raise ValueError("Response is outside the configured scale")

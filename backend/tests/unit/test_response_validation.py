import pytest

from app.services.response_validation import validate_format, validate_response


def test_list_choose_format_requires_trimmed_unique_non_blank_options():
    response_format = {"kind": "list-choose", "options": [" Alpha ", "Beta"]}

    validate_format(response_format)

    assert response_format["options"] == ["Alpha", "Beta"]


@pytest.mark.parametrize(
    "options",
    [
        [],
        ["Alpha", "  "],
        ["Alpha", " alpha "],
    ],
)
def test_list_choose_format_rejects_invalid_options(options):
    with pytest.raises(ValueError):
        validate_format({"kind": "list-choose", "options": options})


def test_list_choose_response_must_match_one_configured_option():
    response_format = {"kind": "list-choose", "options": ["Alpha", "Beta"]}

    validate_response(response_format, "Beta")

    with pytest.raises(ValueError, match="configured choices"):
        validate_response(response_format, "Gamma")


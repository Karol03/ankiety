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


def test_list_choose_format_enforces_option_length_and_count_limits():
    with pytest.raises(ValueError, match="at most 256"):
        validate_format({"kind": "list-choose", "options": ["x" * 257]})

    with pytest.raises(ValueError, match="at most 10000"):
        validate_format({"kind": "list-choose", "options": [str(index) for index in range(10001)]})

    options = [str(index) for index in range(10000)]
    validate_format({"kind": "list-choose", "options": options})



NUMBER = {"kind": "number", "min": 30, "max": 250, "units": ["kg", "lb"]}


def test_number_format_validation():
    from app.schemas.survey import NumberResponseFormat

    fmt = NumberResponseFormat(kind="number", units=[" kg ", "lb"], min=1, max=1)
    assert fmt.units == ["kg", "lb"] and fmt.unit == "kg"
    for bad in (
        {"min": 10, "max": 5},
        {"units": ["kg", "KG"]},
        {"units": [" "]},
        {"units": [str(i) for i in range(11)]},
    ):
        with pytest.raises(ValueError):
            NumberResponseFormat(kind="number", **bad)
        with pytest.raises(ValueError):
            validate_format({"kind": "number", **bad})
    validate_format({"kind": "number"})


def test_number_answer_range_and_units():
    validate_response(NUMBER, {"value": 30, "unit": "kg"})
    validate_response(NUMBER, {"value": 250.0, "unit": "lb"})
    with pytest.raises(ValueError, match="between 30 and 250"):
        validate_response(NUMBER, {"value": 20, "unit": "kg"})
    with pytest.raises(ValueError, match="unit is not one"):
        validate_response(NUMBER, 50)
    with pytest.raises(ValueError, match="unit is not one"):
        validate_response(NUMBER, {"value": 50, "unit": "g"})
    for bad in (True, float("nan"), float("inf"), "5"):
        with pytest.raises(ValueError, match="must be a number"):
            validate_response({"kind": "number", "unit": "cm", "min": 0}, bad)
    validate_response({"kind": "number", "unit": "cm", "min": 0}, 170)
    with pytest.raises(ValueError, match="at least 0 cm"):
        validate_response({"kind": "number", "unit": "cm", "min": 0}, -1)
    validate_response({"kind": "number"}, -999)


def test_number_statistics_list_values_with_units():
    from app.services.statistics_service import _summarize_question

    summary = _summarize_question(
        "q", "Weight", 1, NUMBER,
        [{"value": 40, "unit": "kg"}, {"value": 60, "unit": "kg"}, {"value": 100, "unit": "lb"}], 3,
    )
    assert summary["values"] == [{"value": 40, "unit": "kg"}, {"value": 60, "unit": "kg"}, {"value": 100, "unit": "lb"}]
    assert "numeric" not in summary and "by_unit" not in summary
    single = _summarize_question("q", "W", 1, {"kind": "number", "unit": "kg"}, [1, 3], 2)
    assert single["values"] == [{"value": 1, "unit": "kg"}, {"value": 3, "unit": "kg"}] and single["units"] == ["kg"]


def test_statistics_keep_stored_answers_after_config_change():
    from app.services.statistics_service import _summarize_question

    changed = {"kind": "number", "unit": "kg", "min": 100, "max": 200}
    summary = _summarize_question("q", "W", 1, changed, [10, 20], 2)
    assert [entry["value"] for entry in summary["values"]] == [10, 20]

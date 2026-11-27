from app.services.response_validation import validate_format, validate_response
from app.services.statistics_service import _summarize_question


def test_scale_format_and_response_are_validated():
    response_format = {"kind": "scale", "min": 1, "max": 5}
    validate_format(response_format)
    validate_response(response_format, 3)


def test_text_limit_is_enforced():
    response_format = {"kind": "text", "max_length": 3}
    validate_response(response_format, "yes")
    try:
        validate_response(response_format, "long")
    except ValueError as exc:
        assert "character limit" in str(exc)
    else:
        raise AssertionError("Expected text limit validation to fail")


def test_summarize_question_preserves_zero_count_choice_options_and_missing_values():
    summary = _summarize_question(
        "choice", "Choice", 2, {"kind": "choice", "options": ["Yes", "No"]}, ["Yes"], 3
    )
    assert summary["distribution"] == {"Yes": 1, "No": 0}
    assert summary["missing_count"] == 2
    assert summary["question_revision"] == 2


def test_summarize_question_preserves_zero_count_list_choose_options():
    summary = _summarize_question(
        "list", "Preference", 1, {"kind": "list-choose", "options": ["Alpha", "Beta"]}, ["Beta"], 2
    )
    assert summary["distribution"] == {"Alpha": 0, "Beta": 1}
    assert summary["missing_count"] == 1


def test_summarize_question_calculates_scale_numeric_and_text_values():
    scale = _summarize_question("scale", "Scale", 1, {"kind": "scale", "min": 1, "max": 3}, [1, 3], 2)
    number = _summarize_question("number", "Number", 1, {"kind": "number", "unit": "kg"}, [2, 4], 2)
    text = _summarize_question("text", "Text", 1, {"kind": "text", "max_length": 100}, ["a", "b"], 3)
    assert scale["distribution"] == {"1": 1, "2": 0, "3": 1}
    assert number["numeric"] == {"count": 2, "minimum": 2.0, "maximum": 4.0, "average": 3.0}
    assert number["unit"] == "kg"
    assert text["text"] == {"count": 2, "max_length": 100}

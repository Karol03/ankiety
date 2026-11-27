import pytest
from pydantic import ValidationError

from app.schemas.response_scripts import ResponseScriptIn


@pytest.mark.parametrize("content", ["", "   \n\t "])
def test_empty_or_whitespace_rejected(content):
    with pytest.raises(ValidationError):
        ResponseScriptIn(content=content)


def test_limit_boundaries_and_message():
    assert len(ResponseScriptIn(content="a" * 5000).content) == 5000
    with pytest.raises(ValidationError, match="5,000"):
        ResponseScriptIn(content="a" * 5001)


def test_indentation_preserved_verbatim():
    code = "  if x:\n\treturn 1\n  "
    assert ResponseScriptIn(content=code).content == code

import gzip
import pytest

from app.api.errors import APIError
from app.services import credential_validation as cv


@pytest.mark.parametrize("name", ["An3a", "", "   ", "Xqzzy", "Ann a", "A" * 101])
def test_invalid_names(name):
    with pytest.raises(APIError) as exc:
        cv.validate_name(name)
    assert exc.value.code == "invalid_name"


def test_valid_names():
    assert cv.validate_name("  anna ") == "anna"
    assert cv.validate_name("JOHN") == "JOHN"


def test_unicode_letters_pass_character_check(monkeypatch):
    class Dataset:
        def search(self, name):
            return {"first_name": None, "last_name": {"rank": 1}}

    monkeypatch.setattr(cv, "_dataset", Dataset())
    assert cv.validate_name("Żółć") == "Żółć"


def test_compact_name_index_avoids_loading_names_dataset(tmp_path, monkeypatch):
    index = tmp_path / "name_index.txt.gz"
    with gzip.open(index, "wt", encoding="utf-8") as names_file:
        names_file.write("anna\n")

    monkeypatch.setattr(cv, "_dataset", None)
    monkeypatch.setattr(cv, "_NAME_INDEX_PATH", index)

    assert cv.validate_name("Anna") == "Anna"


def test_password_strength():
    with pytest.raises(APIError) as exc:
        cv.validate_password_strength("password123", "Anna", "anna_k")
    assert exc.value.code == "weak_password"
    cv.validate_password_strength("correct horse battery", "Anna", "anna_k")
    with pytest.raises(APIError):
        cv.validate_password_strength("annaanna1", "Anna", "anna_k")

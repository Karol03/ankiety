import pytest

from app.api.errors import APIError
from app.services import credential_validation as cv


@pytest.mark.parametrize("name", ["An3a", "", "   ", "Ann a", "Ann-a", "A" * 101])
def test_invalid_names(name):
    with pytest.raises(APIError) as exc:
        cv.validate_name(name)
    assert exc.value.code == "invalid_name"


@pytest.mark.parametrize("name", ["Karol", "JOANNA", "Marek55", "Mateusz__51"])
def test_names_containing_polish_first_names_are_in_use(name):
    with pytest.raises(APIError) as exc:
        cv.validate_name(name)
    assert exc.value.code == "name_in_use"
    assert exc.value.message == "To imię jest już w użyciu"


def test_names_without_list_matches_pass_character_check():
    assert cv.validate_name("Xavier") == "Xavier"
    assert cv.validate_name("Żółć") == "Żółć"


def test_local_name_index_is_loaded_without_names_dataset(tmp_path, monkeypatch):
    index = tmp_path / "polish_first_names.txt"
    index.write_text("anna\nłucja\n", encoding="utf-8")

    monkeypatch.setattr(cv, "_names", None)
    monkeypatch.setattr(cv, "_NAME_INDEX_PATH", index)

    with pytest.raises(APIError) as exc:
        cv.validate_name("ANNA")
    assert exc.value.code == "name_in_use"
    assert cv.validate_name("Xavier") == "Xavier"


@pytest.mark.parametrize(
    "email",
    ["", "anna", "anna@", "@test.pl", "anna@test", "anna@test.p", "an na@test.pl", "anna..k@test.pl",
     ".anna@test.pl", "anna@-test.pl", "anna@test..pl", "a@b.c", "x" * 250 + "@t.pl"],
)
def test_invalid_emails(email):
    with pytest.raises(APIError) as exc:
        cv.validate_email(email)
    assert exc.value.code == "invalid_email"
    assert exc.value.message == "Wpisz prawidłowy adres e-mail"


@pytest.mark.parametrize("email", ["anna@test.pl", "Anna.Nowak+ankieta@mail.example.com", "  a_b-c@sub.domain.io  "])
def test_valid_emails(email):
    assert cv.validate_email(email) == email.strip()
    assert cv.is_valid_email(email)


def test_password_strength():
    with pytest.raises(APIError) as exc:
        cv.validate_password_strength("password123", "Xavier", "xavier_k")
    assert exc.value.code == "weak_password"
    cv.validate_password_strength("correct horse battery", "Xavier", "xavier_k")
    with pytest.raises(APIError):
        cv.validate_password_strength("xavierxavier1", "Xavier", "xavier_k")

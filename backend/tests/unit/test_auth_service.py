from app.auth.service import hash_password, normalize_identifier, verify_password


def test_identifier_and_password_helpers():
    assert normalize_identifier("  Person@Test.Local ") == "person@test.local"
    password_hash = hash_password("Correct-Horse-Battery-9")
    assert verify_password(password_hash, "Correct-Horse-Battery-9")
    assert not verify_password(password_hash, "wrong")

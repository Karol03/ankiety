from app.auth.service import hash_password, normalize_identifier, verify_password


def test_identifier_and_password_helpers():
    assert normalize_identifier("  Person@Test.Local ") == "person@test.local"
    password_hash = hash_password("Password123!")
    assert verify_password(password_hash, "Password123!")
    assert not verify_password(password_hash, "wrong")

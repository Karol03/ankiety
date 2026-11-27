from app.auth.service import allow_login


def test_login_rate_limit_is_bounded():
    identifier = "rate-limit-test@example.local"
    assert all(allow_login(identifier, limit=2) for _ in range(2))
    assert allow_login(identifier, limit=2) is False

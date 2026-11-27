from __future__ import annotations

from fastapi import Cookie, Header, HTTPException, status

from app.auth.service import session_record


def current_session(
    session: str | None = Cookie(default=None, alias="survey_session"),
    csrf: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> dict:
    if not session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    record = session_record(session)
    if not record:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")
    record["raw_session"] = session
    record["request_csrf"] = csrf
    return record


def require_csrf(session: dict) -> None:
    if session.get("request_csrf") != session["csrf_token"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="CSRF validation failed")


def require_admin(session: dict) -> dict:
    if session["role"] != "administrator":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required")
    return session

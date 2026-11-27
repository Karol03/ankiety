from __future__ import annotations

from fastapi import Cookie, Header, HTTPException, status

from app.auth.service import session_record
from app.api.messages import ADMIN_REQUIRED, AUTHENTICATION_REQUIRED, CSRF_FAILED, SESSION_EXPIRED


def current_session(
    session: str | None = Cookie(default=None, alias="survey_session"),
    csrf: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> dict:
    if not session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=AUTHENTICATION_REQUIRED)
    record = session_record(session)
    if not record:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=SESSION_EXPIRED)
    record["raw_session"] = session
    record["request_csrf"] = csrf
    return record


def require_csrf(session: dict) -> None:
    if session.get("request_csrf") != session["csrf_token"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=CSRF_FAILED)


def require_admin(session: dict) -> dict:
    if session["role"] != "administrator":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ADMIN_REQUIRED)
    return session

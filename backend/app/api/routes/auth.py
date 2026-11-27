import secrets

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response, status

from app.api.dependencies import current_session, require_csrf
from app.api.errors import APIError
from app.api.messages import CSRF_FAILED, login_failure_message
from app.auth.service import COOKIE_SECURE
from app.schemas.auth import AccountResponse, AuthResponse, Credentials, RegisterRequest
from app.schemas.registration import RegistrationStatusResponse
from app.services import registration_service
from app.services.account_service import create_participant
from app.services.auth_service import account_from_session, login, logout
from app.services.progression_service import current_progress
from app.services.registration_service import REGISTRATION_CLOSED_MESSAGE, RegistrationClosedError

router = APIRouter(prefix="/auth", tags=["auth"])


def set_session(response: Response, raw_session: str) -> None:
    response.set_cookie(
        "survey_session",
        raw_session,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=8 * 60 * 60,
    )
    response.set_cookie(
        "survey_csrf",
        "client-read-from-session",
        httponly=False,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=8 * 60 * 60,
    )


@router.get("/csrf")
def csrf(response: Response) -> dict[str, str]:
    token = secrets.token_urlsafe(24)
    response.set_cookie("survey_auth_csrf", token, httponly=False, secure=COOKIE_SECURE, samesite="lax")
    return {"csrf_token": token}


def require_auth_csrf(
    auth_csrf: str | None = Cookie(default=None, alias="survey_auth_csrf"),
    header: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> None:
    if not auth_csrf or not header or not secrets.compare_digest(auth_csrf, header):
        raise HTTPException(status_code=403, detail=CSRF_FAILED)


@router.get("/registration-status", response_model=RegistrationStatusResponse)
def registration_status() -> dict:
    return registration_service.status()


@router.post("/register", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, _: None = Depends(require_auth_csrf)) -> dict:
    try:
        return create_participant(payload.name, payload.identifier, payload.password)
    except RegistrationClosedError as exc:
        raise APIError(403, "registration_closed", REGISTRATION_CLOSED_MESSAGE) from exc


@router.post("/login", response_model=AuthResponse)
def sign_in(
    credentials: Credentials,
    response: Response,
    _: None = Depends(require_auth_csrf),
    existing_session: str | None = Cookie(default=None, alias="survey_session"),
) -> dict:
    try:
        account, raw_session, csrf = login(credentials.identifier, credentials.password)
    except ValueError as exc:
        code = "login_rate_limited" if str(exc) == "Too many login attempts; try again later" else "invalid_credentials"
        raise APIError(401, code, login_failure_message(code)) from exc
    set_session(response, raw_session)
    response.set_cookie("survey_csrf", csrf, httponly=False, secure=COOKIE_SECURE, samesite="lax", max_age=8 * 60 * 60)
    if existing_session:
        from app.auth.service import revoke_session
        revoke_session(existing_session)
    destination = current_progress(account["id"])
    return {"account": account, "next": destination}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def sign_out(response: Response, session: dict = Depends(current_session)) -> Response:
    require_csrf(session)
    logout(session["raw_session"])
    response.status_code = status.HTTP_204_NO_CONTENT
    response.delete_cookie("survey_session")
    return response


@router.get("/me", response_model=AuthResponse)
def me(session: dict = Depends(current_session)) -> dict:
    account = account_from_session(session)
    return {"account": account, "next": current_progress(account["id"])}

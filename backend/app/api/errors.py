import sqlite3

from fastapi import HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.api.messages import DATABASE_UNAVAILABLE, localized_message


class APIError(Exception):
    def __init__(self, status_code: int, code: str, message: str, field_errors: dict | None = None):
        self.status_code = status_code
        self.code = code
        self.message = message
        self.field_errors = field_errors or {}


def response(status_code: int, code: str, message: str, field_errors: dict | None = None) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"code": code, "message": message, "field_errors": field_errors or {}},
    )


async def api_error_handler(_: Request, exc: APIError) -> JSONResponse:
    return response(
        exc.status_code,
        exc.code,
        localized_message(exc.message),
        {key: localized_message(value) for key, value in exc.field_errors.items()},
    )


async def http_error_handler(_: Request, exc: HTTPException) -> JSONResponse:
    code = {
        401: "authentication_required",
        403: "forbidden",
        404: "not_found",
        409: "conflict",
        422: "validation_error",
    }.get(exc.status_code, "request_error")
    return response(exc.status_code, code, localized_message(str(exc.detail)))


async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = {
        ".".join(str(item) for item in error["loc"]): localized_message(error["msg"])
        for error in exc.errors()
    }
    return response(422, "validation_error", "Walidacja żądania nie powiodła się", fields)


async def database_error_handler(_: Request, exc: sqlite3.OperationalError) -> JSONResponse:
    return response(503, "database_unavailable", DATABASE_UNAVAILABLE)

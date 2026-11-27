import sqlite3

from fastapi import HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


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
    return response(exc.status_code, exc.code, exc.message, exc.field_errors)


async def http_error_handler(_: Request, exc: HTTPException) -> JSONResponse:
    code = {
        401: "authentication_required",
        403: "forbidden",
        404: "not_found",
        409: "conflict",
        422: "validation_error",
    }.get(exc.status_code, "request_error")
    return response(exc.status_code, code, str(exc.detail))


async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields = {".".join(str(item) for item in error["loc"]): error["msg"] for error in exc.errors()}
    return response(422, "validation_error", "Request validation failed", fields)


async def database_error_handler(_: Request, exc: sqlite3.OperationalError) -> JSONResponse:
    return response(503, "database_unavailable", "Database is busy or unavailable; retry the request")

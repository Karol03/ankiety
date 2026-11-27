import logging
import os
import sqlite3
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.errors import (
    APIError,
    api_error_handler,
    database_error_handler,
    http_error_handler,
    response,
    validation_error_handler,
)
from app.api.routes import admin, auth, survey
from app.db.connection import initialize_database
from app.services.credential_validation import _get_name_dataset

app = FastAPI(title="Survey Collection API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    initialize_database()
    if not os.getenv("SKIP_NAME_DATASET_WARMUP"):
        try:
            _get_name_dataset()
        except (ImportError, OSError, ValueError):
            logging.getLogger(__name__).warning("names-dataset warm-up failed", exc_info=True)


@app.middleware("http")
async def no_cache_survey(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(ValueError)
async def value_error_handler(_: Request, exc: ValueError) -> JSONResponse:
    return response(422, "validation_error", str(exc))


app.add_exception_handler(APIError, api_error_handler)
app.add_exception_handler(HTTPException, http_error_handler)
app.add_exception_handler(RequestValidationError, validation_error_handler)
app.add_exception_handler(sqlite3.OperationalError, database_error_handler)


app.include_router(auth.router, prefix="/api")
app.include_router(survey.router, prefix="/api")
app.include_router(admin.router, prefix="/api")

FRONTEND_DIST = Path(__file__).resolve().parents[1] / "static"
if FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.api_route(
    "/{path:path}",
    methods=["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"],
    include_in_schema=False,
)
def frontend(path: str) -> FileResponse:
    if path == "api" or path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")
    index = FRONTEND_DIST / "index.html"
    if not index.is_file():
        raise HTTPException(status_code=404, detail="Frontend is not installed")
    return FileResponse(index)

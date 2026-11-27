import sqlite3

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status

from app.api.dependencies import current_session, require_csrf
from app.api.errors import APIError
from app.schemas.auth import ProgressResponse
from app.schemas.survey import PageSubmissionRequest, PageSubmissionResponse, SurveyPageResponse
from app.services.progression_service import current_progress, page_for_participant
from app.services.question_script_service import run_scripts_for_submission
from app.services.submission_service import submit_page

router = APIRouter(prefix="/survey", tags=["survey"])


@router.get("/progress", response_model=ProgressResponse)
def progress(session: dict = Depends(current_session)) -> dict:
    return current_progress(session["account_id"])


@router.get("/pages/{page_id}", response_model=SurveyPageResponse)
def page(page_id: str, session: dict = Depends(current_session)) -> dict:
    try:
        return page_for_participant(session["account_id"], page_id)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/pages/{page_id}/submissions", response_model=PageSubmissionResponse, status_code=status.HTTP_201_CREATED)
def submission(
    page_id: str,
    request: PageSubmissionRequest,
    background_tasks: BackgroundTasks,
    session: dict = Depends(current_session),
) -> dict:
    require_csrf(session)
    try:
        result = submit_page(session["account_id"], page_id, request.model_dump())
        # Question scripts run after the response is sent, so a slow script
        # never delays the participant.
        background_tasks.add_task(run_scripts_for_submission, result["submission_id"])
        return result
    except sqlite3.OperationalError as exc:
        raise APIError(503, "database_unavailable", "Database is busy or unavailable; retry the request") from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

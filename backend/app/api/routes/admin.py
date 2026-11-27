from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.api.dependencies import current_session, require_admin, require_csrf
from app.api.errors import APIError
from app.schemas.admin import QuestionCreate
from app.schemas.participants import (
    ParticipantListResponse,
    ParticipantProfileResponse,
    ParticipantRemovalResponse,
)
from app.schemas.registration import AdminRegistrationResponse, RegistrationUpdateRequest
from app.schemas.response_scripts import ResponseScriptIn, ResponseScriptOut, ResponseScriptRemoved
from app.schemas.statistics import (
    PresentationResponse,
    StatisticsConfigurationRequest,
    StatisticsConfigurationResponse,
    StatisticsSnapshotResponse,
)
from app.schemas.survey import AdminPageResponse
from app.services import registration_service, response_script_service
from app.services.admin_service import (
    create_question,
    delete_question,
    list_pages,
    list_questions,
    update_question,
)
from app.services.participant_service import (
    ParticipantDataUnavailableError,
    get_profile,
    list_participants,
    remove_participant,
)
from app.services.presentation_service import create_presentation, get_presentation
from app.services.statistics_service import (
    calculate_snapshot,
    get_configuration,
    latest_snapshot,
    save_configuration,
)

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/participants", response_model=ParticipantListResponse)
def participants(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    try:
        return list_participants()
    except ParticipantDataUnavailableError as exc:
        raise APIError(503, "participant_data_unavailable", str(exc)) from exc


@router.get("/participants/{participant_id}", response_model=ParticipantProfileResponse)
def participant_profile(participant_id: str, session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    try:
        return get_profile(participant_id)
    except ParticipantDataUnavailableError as exc:
        raise APIError(503, "participant_data_unavailable", str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/participants/{participant_id}", response_model=ParticipantRemovalResponse)
def remove_participant_route(participant_id: str, session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return remove_participant(participant_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.put("/responses/{response_id}/script", response_model=ResponseScriptOut)
def save_response_script(
    response_id: str, data: ResponseScriptIn, session: dict[str, Any] = Depends(current_session)
) -> dict[str, Any]:
    require_admin(session)
    require_csrf(session)
    try:
        return response_script_service.save_script(response_id, data.content)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/responses/{response_id}/script", response_model=ResponseScriptRemoved)
def remove_response_script(
    response_id: str, session: dict[str, Any] = Depends(current_session)
) -> dict[str, Any]:
    require_admin(session)
    require_csrf(session)
    try:
        return response_script_service.remove_script(response_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/registration", response_model=AdminRegistrationResponse)
def registration(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    return registration_service.current_state()


@router.put("/registration", response_model=AdminRegistrationResponse)
def update_registration(
    data: RegistrationUpdateRequest, session: dict = Depends(current_session)
) -> dict:
    require_admin(session)
    require_csrf(session)
    return registration_service.update_state(data.enabled, data.duration_minutes)


@router.get("/pages", response_model=list[AdminPageResponse])
def pages(session: dict = Depends(current_session)) -> list[dict]:
    require_admin(session)
    return list_pages()


@router.get("/questions")
def questions(page_id: str | None = None, session: dict = Depends(current_session)) -> list[dict]:
    require_admin(session)
    return list_questions(page_id)


@router.post("/questions", status_code=status.HTTP_201_CREATED)
def question(data: QuestionCreate, session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return create_question(data.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.put("/questions/{question_id}")
def update_question_route(
    question_id: str, data: QuestionCreate, session: dict = Depends(current_session)
) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return update_question(question_id, data.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question_route(question_id: str, session: dict = Depends(current_session)) -> Response:
    require_admin(session)
    require_csrf(session)
    try:
        delete_question(question_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/statistics/configuration", response_model=StatisticsConfigurationResponse)
def statistics_configuration(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    return get_configuration()


@router.put("/statistics/configuration", response_model=StatisticsConfigurationResponse)
def update_statistics_configuration(
    data: StatisticsConfigurationRequest, session: dict = Depends(current_session)
) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return save_configuration(data.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/statistics", response_model=StatisticsSnapshotResponse)
def statistics(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    return latest_snapshot()


@router.post("/statistics/refresh", response_model=StatisticsSnapshotResponse)
def refresh_statistics(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return calculate_snapshot()
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/statistics/present", response_model=PresentationResponse)
def present_statistics(data: dict[str, str], session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return create_presentation(data.get("snapshot_id", ""))
    except (RuntimeError, ValueError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/statistics/presentations/{job_id}.pdf")
def download_presentation(job_id: str, session: dict = Depends(current_session)) -> Response:
    require_admin(session)
    try:
        content, filename = get_presentation(job_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return Response(
        content=content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.api.dependencies import current_session, require_admin, require_csrf
from app.api.errors import APIError
from app.schemas.admin import QuestionCreate, QuestionOrder
from app.schemas.participants import (
    ParticipantListResponse,
    ParticipantProfileResponse,
    ParticipantRemovalResponse,
)
from app.schemas.registration import AdminRegistrationResponse, RegistrationUpdateRequest
from app.schemas.statistics import (
    PresentationResponse,
    ReportSettings,
    ReportSettingsResponse,
    StatisticsSnapshotResponse,
)
from app.schemas.survey import AdminPageResponse
from app.services import registration_service, report_settings_service
from app.services.question_export_service import build_export
from app.services.question_script_service import script_environment
from app.services.admin_service import (
    create_question,
    delete_question,
    list_pages,
    list_questions,
    reorder_questions,
    update_question,
)
from app.services.participant_service import (
    ParticipantDataUnavailableError,
    get_profile,
    clear_participant_answers,
    list_participants,
    remove_participant,
)
from app.services.presentation_service import create_presentation, get_presentation
from app.services.statistics_service import (
    calculate_snapshot,
    latest_snapshot,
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


@router.delete("/participants/{participant_id}/responses")
def clear_participant_answers_route(participant_id: str, session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return clear_participant_answers(participant_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/participants/{participant_id}/responses/{question_id}")
def clear_participant_answer_route(
    participant_id: str, question_id: str, session: dict = Depends(current_session)
) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return clear_participant_answers(participant_id, question_id)
    except ValueError as exc:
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
    try:
        return registration_service.update_state(
            data.enabled, data.duration_minutes, open_from=data.open_from, open_until=data.open_until
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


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


@router.get("/questions/export")
def export_questions(session: dict = Depends(current_session)) -> Response:
    require_admin(session)
    content, filename = build_export()
    return Response(
        content=content,
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/scripts/environment")
def scripts_environment(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    return script_environment()


@router.put("/questions/order")
def reorder_questions_route(data: QuestionOrder, session: dict = Depends(current_session)) -> list[dict]:
    require_admin(session)
    require_csrf(session)
    try:
        return reorder_questions(data.question_ids)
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


@router.get("/report-settings", response_model=ReportSettingsResponse)
def report_settings(session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    return report_settings_service.get_settings()


@router.put("/report-settings", response_model=ReportSettingsResponse)
def update_report_settings(data: ReportSettings, session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return report_settings_service.save_settings(data.instructions, data.include_text_answers, data.include_raw_data)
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

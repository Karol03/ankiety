from fastapi import APIRouter, Depends, HTTPException, status

from app.api.dependencies import current_session, require_admin, require_csrf
from app.schemas.admin import QuestionCreate
from app.schemas.survey import AdminPageResponse
from app.services.admin_service import create_question, list_pages

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/pages", response_model=list[AdminPageResponse])
def pages(session: dict = Depends(current_session)) -> list[dict]:
    require_admin(session)
    return list_pages()


@router.post("/questions", status_code=status.HTTP_201_CREATED)
def question(data: QuestionCreate, session: dict = Depends(current_session)) -> dict:
    require_admin(session)
    require_csrf(session)
    try:
        return create_question(data.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

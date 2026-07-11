from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from core.database import get_db
from core.security import get_current_user_id
from models.session import Session
from services.parser_service import predict_titles

router = APIRouter(prefix="/predict", tags=["predict"])


class PredictResponse(BaseModel):
    session_id: int
    titles: list[dict]


class ChooseTitleRequest(BaseModel):
    chosen_title: str


@router.get("/{session_id}", response_model=PredictResponse)
async def get_predictions(
    session_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.extracted_info:
        raise HTTPException(status_code=400, detail="Document not yet parsed")

    # Use cached predictions if already generated
    if session.predicted_titles:
        return PredictResponse(session_id=session_id, titles=session.predicted_titles)

    try:
        titles = await predict_titles(session.extracted_info)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Prediction failed: {str(e)}")

    session.predicted_titles = titles
    await db.commit()

    return PredictResponse(session_id=session_id, titles=titles)


@router.post("/{session_id}/choose")
async def choose_title(
    session_id: int,
    body: ChooseTitleRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    session.chosen_title = body.chosen_title
    await db.commit()

    return {"session_id": session_id, "chosen_title": body.chosen_title}
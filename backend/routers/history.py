from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db
from core.security import get_current_user_id
from models.session import Session

router = APIRouter(prefix="/history", tags=["history"])


@router.get("")
async def list_sessions(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Session)
        .where(Session.user_id == user_id)
        .order_by(Session.created_at.desc())
    )
    sessions = result.scalars().all()

    return [
        {
            "session_id": s.id,
            "doc_type": s.doc_type,
            "file_name": s.file_name,
            "chosen_title": s.chosen_title,
            "total_score": s.result.total_score if s.result else None,
            "created_at": s.created_at.isoformat(),
        }
        for s in sessions
    ]


@router.get("/{session_id}")
async def get_session_detail(
    session_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "session_id": session.id,
        "doc_type": session.doc_type,
        "file_name": session.file_name,
        "extracted_info": session.extracted_info,
        "predicted_titles": session.predicted_titles,
        "chosen_title": session.chosen_title,
        "exam": session.exam,
        "answers": session.answers,
        "result": {
            "total_score": session.result.total_score,
            "mcq_score": session.result.mcq_score,
            "essay_score": session.result.essay_score,
            "feedback": session.result.feedback,
            "recommendations": session.result.recommendations,
            "created_at": session.result.created_at.isoformat(),
        } if session.result else None,
        "created_at": session.created_at.isoformat(),
    }
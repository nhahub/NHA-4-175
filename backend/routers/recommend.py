import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.security import get_current_user_id
from models.session import Session
from services.recommendation.service import recommend_topics

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/recommend", tags=["recommend"])


@router.get("/{session_id}")
async def get_recommendations(
    session_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.result:
        raise HTTPException(status_code=400, detail="Evaluate the exam first before requesting recommendations")

    result = session.result

    # Return cached recommendations
    if result.recommendations:
        return {"session_id": session_id, "recommendations": result.recommendations}

    extracted = session.extracted_info or {}
    existing_skills = (
        extracted.get("skills", [])
        + extracted.get("programming_languages", [])
        + extracted.get("frameworks_and_tools", [])
    )

    try:
        topics = await recommend_topics(
            job_title=session.chosen_title,
            existing_skills=list(dict.fromkeys(existing_skills)),
            score=result.total_score,
        )
    except Exception as e:
        logger.exception("Recommendation generation failed for session_id=%s", session_id)
        raise HTTPException(status_code=502, detail=f"Recommendation failed: {str(e)}")

    result.recommendations = topics
    await db.commit()

    return {"session_id": session_id, "recommendations": topics}
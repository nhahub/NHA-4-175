import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.security import get_current_user_id
from models.session import Session
from models.result import Result
from schemas.evaluate import EvaluateResponse
from services.exam.evaluator import evaluate_answers

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/evaluate", tags=["evaluate"])


@router.post("/{session_id}", response_model=EvaluateResponse)
async def evaluate_session(
    session_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.answers:
        raise HTTPException(status_code=400, detail="No answers submitted yet")

    # Return cached result if exists
    if session.result:
        r = session.result
        return EvaluateResponse(
            session_id=session_id,
            total_score=r.total_score,
            mcq_score=r.mcq_score,
            essay_score=r.essay_score,
            feedback=r.feedback,
        )

    try:
        evaluation = await evaluate_answers(
            questions=session.exam,
            answers=session.answers,
            job_title=session.chosen_title,
        )
    except Exception as e:
        logger.exception("Answer evaluation failed for session_id=%s", session_id)
        raise HTTPException(status_code=502, detail=f"Evaluation failed: {str(e)}")

    result = Result(
        session_id=session_id,
        total_score=evaluation["total_score"],
        mcq_score=evaluation["mcq_score"],
        essay_score=evaluation["essay_score"],
        feedback={"per_question": evaluation["per_question"]},
        recommendations=[],  # filled by /recommend
    )
    db.add(result)
    await db.commit()
    await db.refresh(result)

    return EvaluateResponse(
        session_id=session_id,
        total_score=result.total_score,
        mcq_score=result.mcq_score,
        essay_score=result.essay_score,
        feedback=result.feedback,
    )
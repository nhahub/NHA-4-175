from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from core.database import get_db
from core.security import get_current_user_id
from core.timing import measure
from models.session import Session
from services.exam_service import generate_exam

router = APIRouter(prefix="/exam", tags=["exam"])


class ExamResponse(BaseModel):
    session_id: int
    questions: list[dict]
    total_questions: int


class SubmitAnswersRequest(BaseModel):
    answers: dict[str, str]
    user_seconds: float = 0   # الوقت اللي اليوزر اخده لحل الامتحان


def _get_skills(extracted: dict, doc_type: str) -> list[str]:
    if doc_type == "cv":
        skills = extracted.get("skills", [])
        langs = extracted.get("programming_languages", [])
        tools = extracted.get("frameworks_and_tools", [])
        combined = list(dict.fromkeys(skills + langs + tools))
        return combined[:5]
    else:
        skills = extracted.get("required_skills", [])
        langs = extracted.get("programming_languages", [])
        tools = extracted.get("frameworks_and_tools", [])
        combined = list(dict.fromkeys(skills + langs + tools))
        return combined[:5]


@router.post("/{session_id}/generate", response_model=ExamResponse)
async def generate_session_exam(
    session_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.chosen_title:
        raise HTTPException(status_code=400, detail="Please choose a job title first")

    # Return cached exam if already generated
    if session.exam:
        return ExamResponse(
            session_id=session_id,
            questions=session.exam,
            total_questions=len(session.exam),
        )

    skills = _get_skills(session.extracted_info, session.doc_type)
    if not skills:
        raise HTTPException(status_code=400, detail="No skills found in document to build exam from")

    try:
        with measure() as t:
            questions = await generate_exam(skills, session.chosen_title, session.doc_type)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Exam generation failed: {str(e)}")

    session.exam = questions
    timings = dict(session.timings or {})
    timings["exam_gen_seconds"] = t["seconds"]
    session.timings = timings
    await db.commit()

    return ExamResponse(
        session_id=session_id,
        questions=questions,
        total_questions=len(questions),
    )


@router.post("/{session_id}/submit")
async def submit_answers(
    session_id: int,
    body: SubmitAnswersRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(Session, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.exam:
        raise HTTPException(status_code=400, detail="Exam not generated yet")

    session.answers = body.answers

    timings = dict(session.timings or {})
    timings["exam_solve_seconds"] = round(body.user_seconds, 2)
    session.timings = timings
    await db.commit()

    return {"session_id": session_id, "answers_received": len(body.answers)}
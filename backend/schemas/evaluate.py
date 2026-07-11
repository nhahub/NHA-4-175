from pydantic import BaseModel


class EvaluateResponse(BaseModel):
    session_id: int
    total_score: float
    mcq_score: float
    essay_score: float
    feedback: dict

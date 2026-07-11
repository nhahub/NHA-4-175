from pydantic import BaseModel


class ExamResponse(BaseModel):
    session_id: int
    questions: list[dict]
    total_questions: int


class SubmitAnswersRequest(BaseModel):
    answers: dict[str, str]
    user_seconds: float = 0   # الوقت اللي اليوزر اخده لحل الامتحان

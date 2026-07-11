from pydantic import BaseModel


class PredictResponse(BaseModel):
    session_id: int
    titles: list[dict]


class ChooseTitleRequest(BaseModel):
    chosen_title: str

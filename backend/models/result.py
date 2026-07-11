from datetime import datetime, timezone
from sqlalchemy import Integer, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.database import Base


class Result(Base):
    __tablename__ = "results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("sessions.id"), nullable=False)

    total_score: Mapped[float] = mapped_column(Float, nullable=False)          # 0.0 – 100.0
    mcq_score: Mapped[float] = mapped_column(Float, nullable=False)
    essay_score: Mapped[float] = mapped_column(Float, nullable=False)

    feedback: Mapped[dict] = mapped_column(JSON, nullable=False)
    # {
    #   "per_question": [
    #     { "question_id": "...", "score": 0-10, "depth": "...", "clarity": "...", "correctness": "..." }
    #   ]
    # }

    recommendations: Mapped[list] = mapped_column(JSON, nullable=False)
    # [{ "topic": "...", "reason": "...", "keywords": [...] }]

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    session: Mapped["Session"] = relationship("Session", back_populates="result")
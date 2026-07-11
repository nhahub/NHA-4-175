from datetime import datetime, timezone
from sqlalchemy import Integer, String, DateTime, ForeignKey, JSON, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.database import Base


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)

    doc_type: Mapped[str] = mapped_column(String, nullable=False)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_path: Mapped[str] = mapped_column(String, nullable=False)

    extracted_info: Mapped[dict] = mapped_column(JSON, nullable=True)
    predicted_titles: Mapped[list] = mapped_column(JSON, nullable=True)
    chosen_title: Mapped[str] = mapped_column(String, nullable=True)

    exam: Mapped[dict] = mapped_column(JSON, nullable=True)
    answers: Mapped[dict] = mapped_column(JSON, nullable=True)

    # ── Timing fields (كل القيم بالثواني) ──
    timings: Mapped[dict] = mapped_column(JSON, nullable=True, default=dict)
    # {
    #   "parse_seconds": 0,        # system: رفع وتحليل الملف
    #   "predict_seconds": 0,      # system: توقع العناوين
    #   "title_choice_seconds": 0, # user: اختيار العنوان
    #   "exam_gen_seconds": 0,     # system: توليد الامتحان
    #   "exam_solve_seconds": 0,   # user: حل الامتحان
    #   "evaluate_seconds": 0,     # system: التقييم
    #   "recommend_seconds": 0,    # system: التوصيات
    # }

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship("User", back_populates="sessions")
    result: Mapped["Result"] = relationship("Result", back_populates="session", uselist=False, lazy="selectin")
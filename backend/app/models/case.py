"""Case ORM model with pgvector embedding for RAG."""

from datetime import datetime

from pgvector.sqlalchemy import Vector
from sqlalchemy import DateTime, Float, ForeignKey, Integer, JSON, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Case(Base):
    __tablename__ = "cases"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    symptom_text: Mapped[str] = mapped_column(Text, nullable=False)
    symptom_embedding: Mapped[list[float]] = mapped_column(
        Vector(1536), nullable=True
    )
    root_cause_module_id: Mapped[int | None] = mapped_column(
        ForeignKey("modules.id", ondelete="SET NULL"), nullable=True, index=True
    )
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    diagnosis_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    root_cause_module: Mapped["Module | None"] = relationship("Module")

    def __repr__(self) -> str:
        return f"<Case(id={self.id}, symptom={self.symptom_text[:30]}...)>"

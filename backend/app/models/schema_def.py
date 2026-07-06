"""Schema definition ORM model."""

from sqlalchemy import ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class SchemaDef(Base):
    __tablename__ = "schema_defs"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    fields: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    description: Mapped[str] = mapped_column(String(1024), nullable=False, default="")

    topic: Mapped["Topic"] = relationship("Topic", back_populates="schemas")

    def __repr__(self) -> str:
        return f"<SchemaDef(topic_id={self.topic_id}, version={self.version})>"

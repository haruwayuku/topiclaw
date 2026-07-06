"""Module ORM model."""

from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.topic import Topic


class Module(Base):
    __tablename__ = "modules"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    version: Mapped[str] = mapped_column(String(64), nullable=False, default="unknown")
    repo_url: Mapped[str] = mapped_column(String(512), nullable=False, default="")
    code_path: Mapped[str] = mapped_column(String(512), nullable=False, default="")

    # Relationships
    topics: Mapped[list["Topic"]] = relationship(
        "Topic", back_populates="module", foreign_keys="Topic.module_id"
    )

    # Topics this module subscribes to
    subscriptions: Mapped[list["Topic"]] = relationship(
        "Topic",
        secondary="topic_subscribers",
        back_populates="subscribers",
        overlaps="subscribers,subscriptions,subscribed_topics",
    )

    def __repr__(self) -> str:
        return f"<Module(name={self.name}, version={self.version})>"

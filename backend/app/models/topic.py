"""Topic ORM model."""

from sqlalchemy import ForeignKey, String, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(512), unique=True, nullable=False, index=True)
    msg_type: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    schema_hash: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    qos_profile: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Publisher module
    module_id: Mapped[int | None] = mapped_column(
        ForeignKey("modules.id", ondelete="SET NULL"), nullable=True, index=True
    )
    module: Mapped["Module | None"] = relationship(
        "Module", back_populates="topics", foreign_keys=[module_id]
    )

    # Subscriber modules (many-to-many via association table)
    subscribers: Mapped[list["Module"]] = relationship(
        "Module",
        secondary="topic_subscribers",
        back_populates="subscriptions",
        overlaps="subscriptions,subscribed_topics",
    )

    # Schema versions
    schemas: Mapped[list["SchemaDef"]] = relationship(
        "SchemaDef", back_populates="topic", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Topic(name={self.name}, type={self.msg_type})>"


class TopicSubscriber(Base):
    """Association table: Module subscribes to Topic."""

    __tablename__ = "topic_subscribers"

    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id", ondelete="CASCADE"), primary_key=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id", ondelete="CASCADE"), primary_key=True)
    qos: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

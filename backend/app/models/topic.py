"""Topic model. Placeholder — implemented in later tasks."""

from sqlalchemy import Column, Integer

from app.models.base import Base


class Topic(Base):
    """Placeholder — will be implemented in Task 3."""
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True)

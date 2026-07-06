"""Module model. Placeholder — implemented in later tasks."""

from sqlalchemy import Column, Integer

from app.models.base import Base


class Module(Base):
    """Placeholder — will be implemented in Task 3."""
    __tablename__ = "modules"

    id = Column(Integer, primary_key=True)

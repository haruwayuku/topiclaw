"""Schema definition model. Placeholder — implemented in later tasks."""

from sqlalchemy import Column, Integer

from app.models.base import Base


class SchemaDef(Base):
    """Placeholder — will be implemented in Task 3."""
    __tablename__ = "schema_defs"

    id = Column(Integer, primary_key=True)

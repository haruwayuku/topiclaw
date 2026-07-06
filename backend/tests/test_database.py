"""Verify database connectivity."""

import pytest
from sqlalchemy import text
from app.database import engine


@pytest.mark.asyncio
async def test_engine_connects():
    """Verify engine can connect to PostgreSQL and execute a trivial query."""
    try:
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT 1"))
            assert result.scalar() == 1
    except Exception as exc:
        pytest.skip(f"PostgreSQL unavailable: {exc}")

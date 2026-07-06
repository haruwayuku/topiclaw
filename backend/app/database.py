"""Minimal database stub.

Replaced in Task 2 with full SQLAlchemy async engine setup.
"""

import asyncio
from unittest.mock import AsyncMock

# Placeholder engine — replaced by real SQLAlchemy engine in Task 2.
engine = AsyncMock(name="engine")


async def dispose() -> None:
    """Stub: replaced by real engine dispose in Task 2."""
    pass


engine.dispose = dispose

Base = None

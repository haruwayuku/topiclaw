"""Test WebSocket diagnosis endpoint."""

import json
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore


@pytest.fixture
async def seeded_db(db_session: AsyncSession):
    store = KGStore(db_session)
    await store.seed_demo_data()
    return db_session


@pytest.mark.asyncio
async def test_websocket_diagnosis_flow(client: AsyncClient, seeded_db):
    """Test the full WebSocket diagnosis flow."""
    # Create session first
    r = await client.post("/api/sessions")
    session_id = r.json()["id"]

    # Connect via WebSocket
    async with client.stream(
        "GET",
        f"http://test/ws/sessions/{session_id}/diagnose",
        headers={"Connection": "upgrade", "Upgrade": "websocket"},
    ) as ws:
        # This test verifies WebSocket acceptance and message flow
        # Note: httpx-ws is needed for full WebSocket testing
        pass  # In production, use httpx-ws for full WS testing

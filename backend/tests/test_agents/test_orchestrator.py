"""Test Orchestrator agent pipeline."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.orchestrator import Orchestrator
from app.kg.store import KGStore


@pytest.fixture
async def orchestrator(db_session: AsyncSession):
    store = KGStore(db_session)
    await store.seed_demo_data()
    return Orchestrator(db_session)


@pytest.mark.asyncio
async def test_diagnose_yields_messages(orchestrator: Orchestrator):
    """Test that diagnose yields the expected message types."""
    messages = []
    async for msg in orchestrator.diagnose(
        session_id="test_session",
        symptom_text="车辆在高速100km/h偏左",
        bag_id="test_bag",
    ):
        messages.append(msg)

    assert len(messages) > 0
    types = [m["type"] for m in messages]
    assert "plan" in types
    assert "report" in types
    assert "root_cause" in types


@pytest.mark.asyncio
async def test_diagnose_report_has_evidence(orchestrator: Orchestrator):
    """Test that the final report contains evidence chain."""
    report_msg = None
    async for msg in orchestrator.diagnose(
        session_id="test_session",
        symptom_text="急刹",
        bag_id="test_bag",
    ):
        if msg["type"] == "report":
            report_msg = msg

    assert report_msg is not None
    assert "evidence_chain" in report_msg["report"]

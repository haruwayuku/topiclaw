"""End-to-end integration test for the diagnosis pipeline."""

import pytest
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore
from app.main import app


@pytest.fixture
async def seeded_client(db_session: AsyncSession):
    """Client with seeded KG data."""
    store = KGStore(db_session)
    await store.seed_demo_data()
    # Commit so that data is visible to API endpoint sessions from other connections.
    await db_session.commit()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.mark.asyncio
async def test_full_diagnosis_flow(seeded_client: AsyncClient):
    """Test: create session -> query topology -> find path -> upload bag."""

    # 1. Create session
    r = await seeded_client.post("/api/sessions")
    assert r.status_code == 200
    session_id = r.json()["id"]

    # 2. Query topology modules
    r = await seeded_client.get("/api/topology/modules")
    assert r.status_code == 200
    modules = r.json()
    assert len(modules) >= 4

    # 3. Find path between perception and control
    r = await seeded_client.get(
        "/api/topology/path?from_module=perception&to_module=control"
    )
    assert r.status_code == 200
    path_data = r.json()
    assert path_data["found"] is True

    # 4. Get full topology for visualization
    r = await seeded_client.get("/api/topology/full")
    assert r.status_code == 200
    topo = r.json()
    assert len(topo["nodes"]) > 0
    assert len(topo["edges"]) > 0

    # 5. Upload a bag file
    content = b"mock bag data for testing"
    files = {"file": ("integration_test.bag", content, "application/octet-stream")}
    r = await seeded_client.post(
        f"/api/sessions/{session_id}/upload", files=files
    )
    assert r.status_code == 200
    assert r.json()["filename"] == "integration_test.bag"


@pytest.mark.asyncio
async def test_orchestrator_with_seeded_data(db_session: AsyncSession):
    """Test orchestrator pipeline end-to-end with seeded KG data."""
    store = KGStore(db_session)
    await store.seed_demo_data()

    from app.agents.orchestrator import Orchestrator

    orchestrator = Orchestrator(db_session)
    messages = []

    async for msg in orchestrator.diagnose(
        session_id="integration_test",
        symptom_text="车辆在高速100km/h时持续偏左约5秒",
        bag_id="test_bag",
    ):
        messages.append(msg)

    # Verify complete message flow
    types = [m["type"] for m in messages]
    assert "plan" in types
    assert "agent_action" in types
    assert "agent_result" in types
    assert "report" in types

    # Final report should contain expected fields
    report_msgs = [m for m in messages if m["type"] == "report"]
    assert len(report_msgs) == 1
    report = report_msgs[0]["report"]
    assert "symptom" in report
    assert "root_cause" in report
    assert "evidence_chain" in report

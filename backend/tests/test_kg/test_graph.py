"""Test graph traversal operations."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore
from app.kg.graph import GraphTraversal


@pytest.fixture
async def populated_graph(db_session: AsyncSession):
    """Seed demo data and return a GraphTraversal instance."""
    store = KGStore(db_session)
    await store.seed_demo_data()
    return GraphTraversal(db_session)


@pytest.mark.asyncio
async def test_upstream_trace(populated_graph: GraphTraversal):
    chain = await populated_graph.upstream_trace("/control/steering_cmd")
    assert len(chain) >= 1
    assert chain[0]["module"] == "control"
    assert chain[0]["topic_out"] == "/control/steering_cmd"


@pytest.mark.asyncio
async def test_downstream_impact(populated_graph: GraphTraversal):
    impact = await populated_graph.downstream_impact("planning")
    assert len(impact) == 1
    assert "/planning/trajectory" in [i["topic"] for i in impact]
    assert "control" in impact[0]["subscribers"]


@pytest.mark.asyncio
async def test_find_path(populated_graph: GraphTraversal):
    path = await populated_graph.find_path("perception", "control")
    assert path is not None
    assert len(path) >= 2
    # First hop: perception -> prediction (or planning)
    assert path[0]["from_module"] == "perception"
    # Last hop should reach control
    assert path[-1]["to_module"] == "control"


@pytest.mark.asyncio
async def test_full_topology(populated_graph: GraphTraversal):
    topo = await populated_graph.get_full_topology()
    assert len(topo["nodes"]) >= 8  # 5 modules + at least 3 topics
    assert len(topo["edges"]) >= 4
    assert all("data" in n for n in topo["nodes"])
    assert all("data" in e for e in topo["edges"])

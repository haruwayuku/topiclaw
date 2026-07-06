"""Test Topology Agent."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.topology_agent import TopologyAgent
from app.kg.store import KGStore


@pytest.fixture
async def agent(db_session: AsyncSession) -> TopologyAgent:
    store = KGStore(db_session)
    await store.seed_demo_data()
    return TopologyAgent(db_session)


@pytest.mark.asyncio
async def test_get_upstream(agent: TopologyAgent):
    result = await agent.execute("get_upstream", {"topic_name": "/control/steering_cmd"})
    chain = result.result["chain"]
    assert len(chain) >= 1
    assert chain[0]["module"] == "control"


@pytest.mark.asyncio
async def test_get_downstream(agent: TopologyAgent):
    result = await agent.execute("get_downstream", {"module_name": "planning"})
    impact = result.result["impact"]
    assert len(impact) >= 1


@pytest.mark.asyncio
async def test_find_path(agent: TopologyAgent):
    result = await agent.execute("find_path", {"from_module": "perception", "to_module": "control"})
    assert result.result["found"] is True
    assert len(result.result["path"]) >= 2


@pytest.mark.asyncio
async def test_get_full_topology(agent: TopologyAgent):
    result = await agent.execute("get_full_topology", {})
    assert len(result.result["nodes"]) >= 5
    assert len(result.result["edges"]) >= 4


@pytest.mark.asyncio
async def test_get_module_info(agent: TopologyAgent):
    result = await agent.execute("get_module_info", {"module_name": "control"})
    assert result.result["name"] == "control"
    assert "published_topics" in result.result
    assert "subscribed_topics" in result.result


@pytest.mark.asyncio
async def test_get_topic_info(agent: TopologyAgent):
    result = await agent.execute("get_topic_info", {"topic_name": "/planning/trajectory"})
    assert result.result["publisher"] == "planning"
    assert "control" in result.result["subscribers"]

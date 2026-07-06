"""Test Bag Scanner Agent."""

import pytest

from app.agents.bag_scanner import BagScannerAgent
from app.bag.mock_parser import MockBagParser


@pytest.fixture
def agent():
    parser = MockBagParser()
    parser.register_bag("test_bag")
    return BagScannerAgent(session=None, parser=parser)


@pytest.mark.asyncio
async def test_list_topics(agent: BagScannerAgent):
    result = await agent.execute("list_topics", {"bag_id": "test_bag"})
    assert result.result["bag_id"] == "test_bag"
    assert len(result.result["topics"]) >= 4


@pytest.mark.asyncio
async def test_detect_anomaly_spike(agent: BagScannerAgent):
    result = await agent.execute("detect_anomaly", {
        "bag_id": "test_bag",
        "topic": "/control/steering_cmd",
        "check_type": "spike",
        "time_range": [0, 10],
    })
    assert result.tool_name == "detect_anomaly"
    assert "anomaly_count" in result.result


@pytest.mark.asyncio
async def test_cross_compare(agent: BagScannerAgent):
    result = await agent.execute("cross_compare", {
        "bag_id": "test_bag",
        "topics": ["/planning/trajectory", "/control/steering_cmd"],
        "time_range": [5, 15],
    })
    assert "correlations" in result.result
    assert "findings" in result.result


@pytest.mark.asyncio
async def test_detect_injected_anomaly():
    parser = MockBagParser()
    parser.register_bag("anomaly_bag")
    parser.inject_anomaly("anomaly_bag", "/planning/trajectory", "spike", at_time=5.0, magnitude=5.0)
    agent = BagScannerAgent(session=None, parser=parser)

    result = await agent.execute("detect_anomaly", {
        "bag_id": "anomaly_bag",
        "topic": "/planning/trajectory",
        "check_type": "spike",
        "time_range": [0, 10],
        "params": {"threshold": 2.5},
    })
    assert result.result["anomaly_count"] > 0

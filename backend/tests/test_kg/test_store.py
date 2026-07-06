"""Test KG store CRUD operations."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore


@pytest.fixture
def store(db_session: AsyncSession) -> KGStore:
    return KGStore(db_session)


@pytest.mark.asyncio
async def test_add_module(store: KGStore):
    module = await store.add_module("perception", "v1.0", "git://perc", "perc/")
    assert module.name == "perception"
    assert module.version == "v1.0"

    # Duplicate name raises
    with pytest.raises(ValueError, match="already exists"):
        await store.add_module("perception", "v1.1", "", "")


@pytest.mark.asyncio
async def test_add_topic_with_publisher(store: KGStore):
    await store.add_module("planning", "v2.0", "git://plan", "plan/")
    topic = await store.add_topic(
        name="/planning/trajectory",
        msg_type="TrajectoryMsg",
        publisher_module_name="planning",
        qos_profile={"reliability": "reliable", "durability": "volatile"},
    )
    assert topic.name == "/planning/trajectory"
    assert topic.module.name == "planning"


@pytest.mark.asyncio
async def test_add_subscription(store: KGStore):
    await store.add_module("planning", "v2.0", "", "")
    await store.add_module("control", "v1.8", "", "")
    await store.add_topic("/planning/trajectory", "TrajectoryMsg", "planning")

    await store.add_subscription("/planning/trajectory", "control", {"reliability": "reliable"})

    topic = await store.get_topic("/planning/trajectory")
    assert len(topic.subscribers) == 1
    assert topic.subscribers[0].name == "control"


@pytest.mark.asyncio
async def test_seed_demo_data(store: KGStore):
    await store.seed_demo_data()
    modules = await store.list_modules()
    assert len(modules) >= 4  # perception, prediction, planning, control
    topics = await store.list_topics()
    assert len(topics) >= 4

"""Test topology API endpoints."""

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
async def test_list_modules(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/modules")
    assert r.status_code == 200
    assert len(r.json()) >= 4


@pytest.mark.asyncio
async def test_get_module(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/modules/control")
    assert r.status_code == 200
    data = r.json()
    assert data["name"] == "control"
    assert "published_topics" in data
    assert "subscribed_topics" in data


@pytest.mark.asyncio
async def test_get_topic(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/topics/planning/trajectory")
    assert r.status_code == 200
    data = r.json()
    assert data["publisher"] == "planning"


@pytest.mark.asyncio
async def test_find_path(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/path?from_module=perception&to_module=control")
    assert r.status_code == 200
    data = r.json()
    assert data["found"] is True


@pytest.mark.asyncio
async def test_full_topology(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/full")
    assert r.status_code == 200
    data = r.json()
    assert "nodes" in data
    assert "edges" in data
    assert len(data["nodes"]) >= 5

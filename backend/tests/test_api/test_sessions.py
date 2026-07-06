"""Test session API endpoints."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_session(client: AsyncClient):
    response = await client.post("/api/sessions")
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert data["status"] == "created"


@pytest.mark.asyncio
async def test_get_session(client: AsyncClient):
    # Create
    r = await client.post("/api/sessions")
    session_id = r.json()["id"]

    # Get
    r = await client.get(f"/api/sessions/{session_id}")
    assert r.status_code == 200
    assert r.json()["id"] == session_id


@pytest.mark.asyncio
async def test_get_nonexistent_session(client: AsyncClient):
    r = await client.get("/api/sessions/nonexistent")
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_upload_bag(client: AsyncClient):
    # Create session
    r = await client.post("/api/sessions")
    session_id = r.json()["id"]

    # Upload
    content = b"mock bag data"
    files = {"file": ("test.bag", content, "application/octet-stream")}
    r = await client.post(f"/api/sessions/{session_id}/upload", files=files)
    assert r.status_code == 200
    data = r.json()
    assert data["filename"] == "test.bag"
    assert data["bag_id"] is not None

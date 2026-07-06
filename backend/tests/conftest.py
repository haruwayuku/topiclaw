"""Shared test fixtures."""

import pytest
from httpx import ASGITransport, AsyncClient
from app.main import create_app
from app.config import Settings


@pytest.fixture
def test_settings() -> Settings:
    return Settings(
        database_url="postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw_test",
        upload_dir="/tmp/topiclaw_test_uploads",
    )


@pytest.fixture
async def client():
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

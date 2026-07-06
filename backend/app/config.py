"""Application configuration via Pydantic Settings."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(env_prefix="TOPICLAW_", env_file=".env")

    # Database
    database_url: str = "postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw"

    # LLM
    anthropic_api_key: str = ""
    llm_model: str = "claude-sonnet-4-6"
    llm_max_tokens: int = 4096

    # File storage
    upload_dir: Path = Path("./uploads")
    max_upload_size_mb: int = 512

    # Redis (for ARQ task queue)
    redis_url: str = "redis://localhost:6379"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: list[str] = ["http://localhost:5173"]


settings = Settings()

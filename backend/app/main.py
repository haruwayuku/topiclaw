"""FastAPI application factory."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup/shutdown lifecycle."""
    # Tables created via Alembic in production; for dev, create on start
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="TopicLaw",
        description="Autonomous driving topic diagnostic platform",
        version="0.1.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    from app.api.sessions import router as sessions_router
    app.include_router(sessions_router)

    from app.api.topology import router as topology_router
    app.include_router(topology_router)

    from app.api.websocket import router as ws_router
    app.include_router(ws_router)

    return app


app = create_app()

"""Session management and bag upload endpoints."""

import uuid
import shutil
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from pydantic import BaseModel

from app.database import get_db
from app.config import settings
from app.kg.store import KGStore
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/api/sessions", tags=["sessions"])

# In-memory session store (replace with DB table in production)
_sessions: dict[str, dict] = {}


class SessionResponse(BaseModel):
    id: str
    status: str
    created_at: str
    bag_id: str | None = None
    bag_name: str | None = None


@router.post("", response_model=SessionResponse)
async def create_session():
    """Create a new diagnostic session."""
    session_id = str(uuid.uuid4())[:8]
    session = {
        "id": session_id,
        "status": "created",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "bag_id": None,
        "bag_name": None,
    }
    _sessions[session_id] = session
    return SessionResponse(**session)


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str):
    """Get session details."""
    session = _sessions.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionResponse(**session)


@router.post("/{session_id}/upload")
async def upload_bag(session_id: str, file: UploadFile = File(...)):
    """Upload a bag file for the session."""
    session = _sessions.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    # Validate size
    file.file.seek(0, 2)
    size = file.file.tell()
    file.file.seek(0)
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if size > max_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.max_upload_size_mb}MB limit")

    # Save file
    upload_dir = settings.upload_dir / session_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_path = upload_dir / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    bag_id = f"{session_id}_{file.filename}"
    session["bag_id"] = bag_id
    session["bag_name"] = file.filename
    session["status"] = "bag_uploaded"
    session["file_path"] = str(file_path)

    return {"bag_id": bag_id, "filename": file.filename, "size_bytes": size}


@router.post("/admin/seed")
async def seed_demo_data(db=Depends(get_db)):
    """Seed the knowledge graph with demo autonomous driving module topology."""
    store = KGStore(db)
    await store.seed_demo_data()
    return {"status": "seeded", "message": "Demo data loaded: 5 modules, 7 topics, 8 subscriptions"}

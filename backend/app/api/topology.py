"""Knowledge Graph topology query endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.kg.store import KGStore
from app.kg.graph import GraphTraversal

router = APIRouter(prefix="/api/topology", tags=["topology"])


@router.get("/modules")
async def list_modules(db: AsyncSession = Depends(get_db)):
    """List all modules."""
    store = KGStore(db)
    modules = await store.list_modules()
    return [
        {"name": m.name, "version": m.version, "repo_url": m.repo_url, "code_path": m.code_path}
        for m in modules
    ]


@router.get("/modules/{name}")
async def get_module(name: str, db: AsyncSession = Depends(get_db)):
    """Get module details including its topics."""
    store = KGStore(db)
    module = await store.get_module(name)
    if module is None:
        raise HTTPException(status_code=404, detail="Module not found")

    # Re-fetch with relationships loaded
    graph = GraphTraversal(db)
    all_modules = await graph._get_module_with_topics(name)
    if all_modules is None:
        raise HTTPException(status_code=404, detail="Module not found")

    return {
        "name": all_modules.name,
        "version": all_modules.version,
        "repo_url": all_modules.repo_url,
        "code_path": all_modules.code_path,
        "published_topics": [
            {"name": t.name, "msg_type": t.msg_type, "qos_profile": t.qos_profile}
            for t in all_modules.topics
        ],
        "subscribed_topics": [
            {"name": t.name, "msg_type": t.msg_type} for t in all_modules.subscriptions
        ],
    }


@router.get("/topics/{name:path}")
async def get_topic(name: str, db: AsyncSession = Depends(get_db)):
    """Get topic details including publisher and subscribers."""
    store = KGStore(db)
    topic = await store.get_topic(f"/{name}" if not name.startswith("/") else name)
    if topic is None:
        raise HTTPException(status_code=404, detail="Topic not found")
    return {
        "name": topic.name,
        "msg_type": topic.msg_type,
        "qos_profile": topic.qos_profile,
        "publisher": topic.module.name if topic.module else None,
        "subscribers": [s.name for s in topic.subscribers],
        "schemas": [{"version": s.version, "fields": s.fields} for s in topic.schemas],
    }


@router.get("/path")
async def find_path(
    from_module: str = Query(..., description="Source module name"),
    to_module: str = Query(..., description="Target module name"),
    db: AsyncSession = Depends(get_db),
):
    """Find the topic-dataflow path between two modules."""
    graph = GraphTraversal(db)
    path = await graph.find_path(from_module, to_module)
    if path is None:
        return {"found": False, "path": None}
    return {"found": True, "path": path}


@router.get("/impact/{module_name}")
async def get_impact(module_name: str, db: AsyncSession = Depends(get_db)):
    """Get downstream impact of a module."""
    graph = GraphTraversal(db)
    impact = await graph.downstream_impact(module_name)
    return {"module": module_name, "impact": impact}


@router.get("/full")
async def get_full_topology(db: AsyncSession = Depends(get_db)):
    """Get complete topology graph for visualization."""
    graph = GraphTraversal(db)
    return await graph.get_full_topology()

"""WebSocket handler for real-time diagnosis streaming."""

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import async_session
from app.agents.orchestrator import Orchestrator

router = APIRouter()


@router.websocket("/ws/sessions/{session_id}/diagnose")
async def diagnose_websocket(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for real-time diagnosis.

    Client sends: {"type": "user_message", "text": "symptom description"}
    Server streams: plan, agent_action, agent_result, evidence, root_cause, report messages.
    """
    await websocket.accept()

    async with async_session() as db_session:
        orchestrator = Orchestrator(db_session)

        try:
            while True:
                raw = await websocket.receive_text()
                msg = json.loads(raw)

                if msg.get("type") == "user_message":
                    symptom_text = msg.get("text", "")
                    bag_id = msg.get("bag_id", "default_bag")

                    # Stream diagnosis messages
                    async for ws_msg in orchestrator.diagnose(session_id, symptom_text, bag_id):
                        await websocket.send_text(json.dumps(ws_msg, ensure_ascii=False))

                elif msg.get("type") == "abort":
                    await websocket.send_text(json.dumps({"type": "status", "status": "aborted"}))
                    break

                elif msg.get("type") == "feedback":
                    # Store feedback for future RAG improvement
                    finding_id = msg.get("finding_id", "")
                    rating = msg.get("rating", "")
                    await websocket.send_text(json.dumps({
                        "type": "status",
                        "status": "feedback_received",
                        "finding_id": finding_id,
                    }))

        except WebSocketDisconnect:
            pass
        except Exception as e:
            await websocket.send_text(json.dumps({
                "type": "error",
                "message": str(e),
            }))

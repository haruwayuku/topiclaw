"""Orchestrator Agent — coordinates specialist agents to diagnose topic issues."""

import json
from datetime import datetime, timezone
from typing import AsyncGenerator

from app.agents.base import AgentBase, ToolDef
from app.agents.bag_scanner import BagScannerAgent
from app.agents.topology_agent import TopologyAgent
from app.agents.code_artifact import CodeArtifactAgent
from app.kg.rag import RAGStore
from app.llm.client import llm_client
from app.llm.prompts import SYMPTOM_CLASSIFIER_SYSTEM, REPORT_SYNTHESIZER_SYSTEM


class Orchestrator:
    """Main orchestrator that coordinates diagnostic agents.

    Flow: Symptom Classification → RAG retrieval → Topology tracing →
          Bag data analysis → Root cause identification → Report synthesis.
    """

    def __init__(self, session):
        self.session = session
        self.bag_scanner = BagScannerAgent(session)
        self.topology = TopologyAgent(session)
        self.code_artifact = CodeArtifactAgent(session)
        self.rag = RAGStore(session)

    async def diagnose(
        self, session_id: str, symptom_text: str, bag_id: str
    ) -> AsyncGenerator[dict, None]:
        """Run the full diagnostic pipeline, yielding WebSocket messages."""

        # --- Phase 1: Symptom Classification ---
        yield self._ws_msg("plan", {
            "phase": "classification",
            "steps": [
                {"id": "1", "agent": "orchestrator", "action": "classify", "description": "Analyzing symptom description...", "status": "in_progress", "depends_on": []},
            ],
        })

        classification = await self._classify_symptom(symptom_text)

        yield self._ws_msg("plan", {
            "phase": "classification",
            "steps": [
                {"id": "1", "agent": "orchestrator", "action": "classify", "description": "Analyzing symptom description...", "status": "completed", "depends_on": []},
            ],
        })

        # --- Phase 2: RAG Retrieval ---
        similar_cases = await self.rag.search_similar(symptom_text, top_k=3)

        # --- Phase 3: Build diagnosis plan ---
        plan_steps = []
        step_id = 2

        # Step: List bag topics
        plan_steps.append({
            "id": str(step_id), "agent": "bag_scanner", "action": "list_topics",
            "description": "Listing all topics in the bag file", "status": "pending", "depends_on": [],
        })
        step_id += 1

        # Steps: Check each candidate topic for anomalies
        candidate_topics = classification.get("candidate_topics", [])
        for topic in candidate_topics[:5]:  # Limit to top 5
            plan_steps.append({
                "id": str(step_id), "agent": "bag_scanner", "action": "detect_anomaly",
                "description": f"Detecting anomalies in {topic}", "status": "pending", "depends_on": ["2"],
                "params": {"topic": topic, "check_type": "spike"},
            })
            step_id += 1

        # Step: Trace upstream from suspicious topics
        for topic in candidate_topics[:3]:
            plan_steps.append({
                "id": str(step_id), "agent": "topology_agent", "action": "get_upstream",
                "description": f"Tracing upstream from {topic}", "status": "pending", "depends_on": [],
                "params": {"topic_name": topic},
            })
            step_id += 1

        yield self._ws_msg("plan", {"phase": "diagnosis", "steps": plan_steps})

        # --- Phase 4: Execute plan ---
        evidence_chain = []

        # Step 2: List bag topics
        yield self._ws_msg("agent_action", {"agent": "bag_scanner", "action": "list_topics", "params": {"bag_id": bag_id}})
        bag_index = await self.bag_scanner.execute("list_topics", {"bag_id": bag_id})
        yield self._ws_msg("agent_result", {"agent": "bag_scanner", "result": bag_index.result})

        # Execute anomaly detection for candidate topics
        anomaly_findings = []
        for topic in candidate_topics[:5]:
            yield self._ws_msg("agent_action", {"agent": "bag_scanner", "action": "detect_anomaly", "params": {"topic": topic}})
            result = await self.bag_scanner.execute("detect_anomaly", {
                "bag_id": bag_id, "topic": topic, "check_type": "spike",
                "time_range": [0, 30], "params": {"threshold": 2.5},
            })
            yield self._ws_msg("agent_result", {"agent": "bag_scanner", "result": result.result})
            if result.result["anomaly_count"] > 0:
                anomaly_findings.append({"topic": topic, "report": result.result})
                evidence_chain.append({
                    "step": len(evidence_chain) + 1,
                    "agent": "bag_scanner",
                    "finding": f"{topic}: {result.result['anomaly_count']} anomalies detected",
                    "confidence": result.confidence,
                })
                yield self._ws_msg("evidence", {"item": evidence_chain[-1]})

        # Trace upstream from anomalous topics
        root_cause_module = None
        root_cause_topic = None
        for finding in anomaly_findings[:3]:
            yield self._ws_msg("agent_action", {"agent": "topology_agent", "action": "get_upstream", "params": {"topic_name": finding["topic"]}})
            upstream = await self.topology.execute("get_upstream", {"topic_name": finding["topic"]})
            yield self._ws_msg("agent_result", {"agent": "topology_agent", "result": upstream.result})

            chain = upstream.result.get("chain", [])
            if chain:
                # The furthest upstream module is the likely root cause
                root_cause_node = chain[-1]
                root_cause_module = root_cause_node["module"]
                root_cause_topic = root_cause_node["topic_out"]
                evidence_chain.append({
                    "step": len(evidence_chain) + 1,
                    "agent": "topology_agent",
                    "finding": f"Traced upstream from {finding['topic']} through {len(chain)} hops to {root_cause_module}",
                    "confidence": 0.85,
                })
                yield self._ws_msg("evidence", {"item": evidence_chain[-1]})

        # --- Phase 5: Root cause synthesis ---
        if root_cause_module and root_cause_topic:
            # Check code analysis (stub in MVP)
            yield self._ws_msg("agent_action", {"agent": "code_artifact", "action": "get_dataflow_summary", "params": {"module_name": root_cause_module}})
            code_result = await self.code_artifact.execute("get_dataflow_summary", {"module_name": root_cause_module})
            yield self._ws_msg("agent_result", {"agent": "code_artifact", "result": code_result.result})

        root_cause = {
            "module": root_cause_module or "unknown",
            "topic": root_cause_topic or "unknown",
            "cause_type": classification.get("symptom_type", "unknown"),
            "confidence": 0.85 if root_cause_module else 0.3,
            "detail": f"Root cause traced to {root_cause_module}" if root_cause_module else "Could not isolate root cause",
            "code_file": None,
            "code_snippet": None,
            "recommendation": f"Inspect {root_cause_module} module logic for {classification.get('symptom_type', 'unknown')} issues.",
        }

        yield self._ws_msg("root_cause", {"finding": root_cause})

        # --- Phase 6: Report ---
        similar_case_texts = [c.symptom_text for c in similar_cases] if similar_cases else []
        report = {
            "session_id": session_id,
            "symptom": symptom_text,
            "root_cause": root_cause,
            "evidence_chain": evidence_chain,
            "similar_cases": similar_case_texts,
            "recommendation": root_cause.get("recommendation", ""),
        }

        yield self._ws_msg("report", {"report": report})

        # Store case for future RAG
        try:
            mod = await self.topology._store.get_module(root_cause_module) if root_cause_module else None
            await self.rag.add_case(
                symptom_text=symptom_text,
                diagnosis_json=report,
                root_cause_module_id=mod.id if mod else None,
                confidence=root_cause["confidence"],
            )
        except Exception:
            pass  # Non-critical: case storage failure shouldn't break diagnosis

    async def _classify_symptom(self, symptom_text: str) -> dict:
        """Use LLM to classify the symptom and generate candidate topics."""
        try:
            response = await llm_client.chat(
                system=SYMPTOM_CLASSIFIER_SYSTEM,
                messages=[{"role": "user", "content": symptom_text}],
            )
            # Extract JSON from response
            text = response.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0]
            elif "```" in text:
                text = text.split("```")[1].split("```")[0]
            return json.loads(text)
        except Exception:
            # Fallback: manual classification
            return {
                "symptom_type": "unknown",
                "conditions": {},
                "candidate_modules": [],
                "candidate_topics": [],
                "diagnosis_strategy": "Manual inspection required.",
            }

    def _ws_msg(self, msg_type: str, data: dict) -> dict:
        """Create a standardized WebSocket message."""
        return {
            "type": msg_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            **data,
        }

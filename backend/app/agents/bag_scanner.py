"""Bag Scanner Agent — analyzes bag data for anomalies."""

from app.agents.base import AgentBase, AgentResult, ToolDef
from app.bag.mock_parser import MockBagParser
from app.bag.scanner import BagScanner


class BagScannerAgent(AgentBase):
    """Agent that scans bag recordings for topic-level anomalies."""

    agent_name = "bag_scanner"

    def __init__(self, session, parser=None):
        super().__init__(session)
        self._parser = parser or MockBagParser()
        self._scanner = BagScanner(self._parser)

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {
                "name": "list_topics",
                "description": "List all topics in a bag file with their metadata (name, type, frame count, time span)",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string", "description": "The bag file identifier"},
                    },
                    "required": ["bag_id"],
                },
            },
            {
                "name": "extract_timeseries",
                "description": "Extract time series data for specific topic fields within a time window",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string"},
                        "topic": {"type": "string", "description": "Topic name, e.g. /planning/trajectory"},
                        "fields": {"type": "array", "items": {"type": "string"}},
                        "time_range": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
                    },
                    "required": ["bag_id", "topic", "fields", "time_range"],
                },
            },
            {
                "name": "detect_anomaly",
                "description": "Detect anomalies (spike, frequency, stale, drop) in a topic's data",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string"},
                        "topic": {"type": "string"},
                        "check_type": {"type": "string", "enum": ["spike", "frequency", "stale"]},
                        "time_range": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
                        "params": {"type": "object"},
                    },
                    "required": ["bag_id", "topic", "check_type", "time_range"],
                },
            },
            {
                "name": "cross_compare",
                "description": "Compare multiple topics in the same time window to find correlations or desyncs",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string"},
                        "topics": {"type": "array", "items": {"type": "string"}, "minItems": 2},
                        "time_range": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
                    },
                    "required": ["bag_id", "topics", "time_range"],
                },
            },
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        if tool_name == "list_topics":
            index = await self._scanner.list_topics(params["bag_id"])
            return self._result(tool_name, {
                "bag_id": index.bag_id,
                "duration": index.duration,
                "topics": [{"name": t.name, "msg_type": t.msg_type,
                            "start_time": t.start_time, "end_time": t.end_time,
                            "frame_count": t.frame_count}
                           for t in index.topics],
            })

        elif tool_name == "extract_timeseries":
            data = await self._scanner.extract_timeseries(
                params["bag_id"], params["topic"], params["fields"],
                tuple(params["time_range"]),
            )
            return self._result(tool_name, {
                "topic": data.topic,
                "time_range": list(data.time_range),
                "frame_count": len(data.frames),
                "sample_frames": [
                    {"timestamp": f.timestamp, "fields": f.fields}
                    for f in data.frames[:10]  # Return first 10 frames as sample
                ],
                "statistics": self._compute_stats(data.frames),
            })

        elif tool_name == "detect_anomaly":
            report = await self._scanner.detect_anomaly(
                params["bag_id"], params["topic"], params["check_type"],
                tuple(params["time_range"]), params.get("params"),
            )
            return self._result(tool_name, {
                "topic": report.topic,
                "check_type": report.check_type,
                "anomaly_count": len(report.anomalies),
                "anomalies": [
                    {"timestamp": a.timestamp, "type": a.anomaly_type,
                     "value": a.value, "detail": a.detail}
                    for a in report.anomalies
                ],
                "summary": report.summary,
            }, confidence=report.confidence)

        elif tool_name == "cross_compare":
            report = await self._scanner.cross_compare(
                params["bag_id"], params["topics"], tuple(params["time_range"]),
            )
            return self._result(tool_name, {
                "topics": report.topics,
                "time_range": list(report.time_range),
                "correlations": report.correlations,
                "findings": report.findings,
            })

        raise ValueError(f"Unknown tool: {tool_name}")

    def _compute_stats(self, frames) -> dict:
        if not frames:
            return {}
        values = [f.fields.get("value", 0) for f in frames]
        n = len(values)
        mean = sum(values) / n
        variance = sum((v - mean) ** 2 for v in values) / n
        sorted_vals = sorted(values)
        return {
            "count": n,
            "mean": round(mean, 4),
            "std": round(variance ** 0.5, 4),
            "min": round(sorted_vals[0], 4),
            "max": round(sorted_vals[-1], 4),
            "p50": round(sorted_vals[n // 2], 4),
        }

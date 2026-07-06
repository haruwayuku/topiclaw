"""Bag Scanner analysis logic — anomaly detection algorithms."""

import math
from dataclasses import dataclass, field
from collections import defaultdict

from app.bag.parser import BagParser, TimeseriesResult, FrameData


@dataclass
class AnomalyEvent:
    timestamp: float
    topic: str
    anomaly_type: str
    value: float
    expected_range: tuple[float, float] | None = None
    detail: str = ""


@dataclass
class AnomalyReport:
    topic: str
    check_type: str
    anomalies: list[AnomalyEvent] = field(default_factory=list)
    summary: dict = field(default_factory=dict)
    confidence: float = 1.0


@dataclass
class ComparisonReport:
    topics: list[str]
    time_range: tuple[float, float]
    aligned_data: dict[str, list[FrameData]] = field(default_factory=dict)
    correlations: dict[str, dict[str, float]] = field(default_factory=dict)
    findings: list[str] = field(default_factory=list)


class BagScanner:
    """Statistical analysis methods for bag data."""

    def __init__(self, parser: BagParser):
        self.parser = parser

    async def list_topics(self, bag_id: str):
        return await self.parser.get_index(bag_id)

    async def extract_timeseries(self, bag_id: str, topic: str, fields: list[str],
                                 time_range: tuple[float, float]) -> TimeseriesResult:
        return await self.parser.extract(bag_id, topic, fields, time_range)

    async def detect_anomaly(
        self, bag_id: str, topic: str, check_type: str,
        time_range: tuple[float, float], params: dict | None = None
    ) -> AnomalyReport:
        """Detect anomalies of a given type in a topic's data."""
        params = params or {}
        threshold = params.get("threshold", 3.0)  # sigma for spike detection
        expected_hz = params.get("expected_hz", None)

        data = await self.parser.extract(bag_id, topic, ["value"], time_range)
        report = AnomalyReport(topic=topic, check_type=check_type)

        if not data.frames:
            report.summary = {"error": "No data in time range"}
            report.confidence = 0.0
            return report

        if check_type == "spike":
            values = [f.fields.get("value", 0) for f in data.frames]
            if len(values) < 3:
                return report
            mean = sum(values) / len(values)
            std = math.sqrt(sum((v - mean) ** 2 for v in values) / len(values))
            if std == 0:
                return report
            for f in data.frames:
                v = f.fields.get("value", 0)
                z_score = abs(v - mean) / std
                if z_score > threshold:
                    report.anomalies.append(AnomalyEvent(
                        timestamp=f.timestamp, topic=topic, anomaly_type="spike",
                        value=v, expected_range=(mean - threshold * std, mean + threshold * std),
                        detail=f"z-score={z_score:.2f}",
                    ))
            report.summary = {"total_frames": len(values), "anomaly_count": len(report.anomalies),
                              "mean": round(mean, 4), "std": round(std, 4)}
            report.confidence = 0.9 if report.anomalies else 0.95

        elif check_type == "frequency":
            timestamps = [f.timestamp for f in data.frames]
            if len(timestamps) < 2:
                return report
            intervals = [timestamps[i+1] - timestamps[i] for i in range(len(timestamps)-1)]
            actual_hz = 1.0 / (sum(intervals) / len(intervals)) if intervals else 0
            report.summary = {"actual_hz": round(actual_hz, 2)}
            if expected_hz:
                deviation = abs(actual_hz - expected_hz) / expected_hz
                if deviation > 0.1:
                    report.anomalies.append(AnomalyEvent(
                        timestamp=timestamps[0], topic=topic, anomaly_type="frequency",
                        value=actual_hz, expected_range=(expected_hz * 0.9, expected_hz * 1.1),
                        detail=f"Expected {expected_hz}Hz, got {actual_hz:.2f}Hz",
                    ))
                    report.confidence = 0.85
                else:
                    report.confidence = 0.95

        elif check_type == "stale":
            values = [f.fields.get("value", 0) for f in data.frames]
            if len(values) < 5:
                return report
            # Detect if value hasn't changed meaningfully
            unique_vals = set(round(v, 2) for v in values)
            if len(unique_vals) < 3:
                report.anomalies.append(AnomalyEvent(
                    timestamp=data.frames[0].timestamp, topic=topic, anomaly_type="stale",
                    value=values[0], detail=f"Value constant across {len(values)} frames",
                ))
                report.confidence = 0.8
            else:
                report.confidence = 0.95
            report.summary = {"unique_values": len(unique_vals), "total_frames": len(values)}

        return report

    async def cross_compare(
        self, bag_id: str, topics: list[str], time_range: tuple[float, float]
    ) -> ComparisonReport:
        """Compare multiple topics in the same time window."""
        report = ComparisonReport(topics=topics, time_range=time_range)
        for topic in topics:
            data = await self.parser.extract(bag_id, topic, ["value"], time_range)
            report.aligned_data[topic] = data.frames

        if len(topics) >= 2:
            t0, t1 = topics[0], topics[1]
            vals0 = [f.fields.get("value", 0) for f in report.aligned_data.get(t0, [])]
            vals1 = [f.fields.get("value", 0) for f in report.aligned_data.get(t1, [])]
            n = min(len(vals0), len(vals1))
            if n > 2:
                mean0 = sum(vals0[:n]) / n
                mean1 = sum(vals1[:n]) / n
                cov = sum((vals0[i] - mean0) * (vals1[i] - mean1) for i in range(n)) / n
                std0 = math.sqrt(sum((v - mean0)**2 for v in vals0[:n]) / n)
                std1 = math.sqrt(sum((v - mean1)**2 for v in vals1[:n]) / n)
                if std0 > 0 and std1 > 0:
                    corr = cov / (std0 * std1)
                    report.correlations[f"{t0} <-> {t1}"] = {"pearson_r": round(corr, 4)}
                    if abs(corr) < 0.3 and n > 100:
                        report.findings.append(
                            f"Weak correlation ({corr:.2f}) between {t0} and {t1} — possible desync"
                        )

        return report

"""Mock bag parser returning synthetic data for development and testing."""

import math
import random
import time
from collections import defaultdict

from app.bag.parser import BagParser, TopicIndex, TopicInfo, TimeseriesResult, FrameData

# Seed for reproducibility
random.seed(42)

# Default topic definitions for mock data
MOCK_TOPICS = [
    ("/perception/objects", "ObjectsMsg", 20, 0, 30.0),
    ("/perception/lanes", "LanesMsg", 20, 0, 30.0),
    ("/localization/pose", "PoseMsg", 100, 0, 30.0),
    ("/prediction/trajs", "TrajectoriesMsg", 10, 0, 30.0),
    ("/planning/trajectory", "TrajectoryMsg", 10, 0, 30.0),
    ("/control/steering_cmd", "SteeringCmd", 50, 0, 30.0),
    ("/control/brake_cmd", "BrakeCmd", 50, 0, 30.0),
]


class MockBagParser(BagParser):
    """Mock parser that generates synthetic bag data.

    Can be configured to inject anomalies at specific topics/times.
    """

    def __init__(self):
        self._bags: dict[str, TopicIndex] = {}
        self._anomalies: dict[str, list[dict]] = defaultdict(list)

    def register_bag(self, bag_id: str, topics: list[tuple] | None = None,
                     duration: float = 30.0) -> TopicIndex:
        """Register a mock bag with known topics."""
        topic_list = topics or MOCK_TOPICS
        infos = []
        for name, mtype, hz, start, end in topic_list:
            frame_count = int((end - start if end > start else duration) * hz)
            infos.append(TopicInfo(
                name=name, msg_type=mtype,
                start_time=start, end_time=end if end > start else duration,
                frame_count=frame_count,
            ))
        index = TopicIndex(bag_id=bag_id, topics=infos, duration=duration)
        self._bags[bag_id] = index
        return index

    def inject_anomaly(self, bag_id: str, topic: str, anomaly_type: str,
                       at_time: float, magnitude: float = 1.0):
        """Inject a synthetic anomaly at a specific time."""
        self._anomalies[bag_id].append({
            "topic": topic, "type": anomaly_type,
            "time": at_time, "magnitude": magnitude,
        })

    async def get_index(self, bag_id: str) -> TopicIndex:
        if bag_id not in self._bags:
            self.register_bag(bag_id)
        return self._bags[bag_id]

    async def extract(self, bag_id: str, topic: str, fields: list[str],
                      time_range: tuple[float, float]) -> TimeseriesResult:
        index = await self.get_index(bag_id)
        topic_info = next((t for t in index.topics if t.name == topic), None)
        if topic_info is None:
            return TimeseriesResult(topic=topic, time_range=time_range, frames=[])

        hz = topic_info.frame_count / index.duration if index.duration > 0 else 10
        t_start, t_end = time_range
        dt = 1.0 / hz
        frames = []

        # Base signal: sine wave with noise
        t = t_start
        while t < t_end:
            frame_data = {}
            for f in fields:
                base = 50.0 * math.sin(2 * math.pi * 0.5 * t) + random.gauss(0, 2)
                frame_data[f] = round(base, 4)
            frames.append(FrameData(timestamp=round(t, 6), fields=frame_data))
            t += dt

        # Inject anomalies
        for anomaly in self._anomalies.get(bag_id, []):
            if anomaly["topic"] != topic:
                continue
            at = anomaly["time"]
            if t_start <= at <= t_end:
                # Find closest frame and perturb
                for frame in frames:
                    if abs(frame.timestamp - at) < dt * 2:
                        if anomaly["type"] == "spike":
                            for f in fields:
                                frame.fields[f] += anomaly["magnitude"] * 50.0
                        elif anomaly["type"] == "drop":
                            for f in fields:
                                frame.fields[f] = 0.0
                        elif anomaly["type"] == "stale":
                            frame.fields[fields[0]] = frame.fields.get(fields[0], 0)

        return TimeseriesResult(topic=topic, time_range=time_range, frames=frames)

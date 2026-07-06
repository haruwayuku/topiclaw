"""Abstract bag parser interface."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class TopicInfo:
    name: str
    msg_type: str
    start_time: float
    end_time: float
    frame_count: int


@dataclass
class FrameData:
    timestamp: float
    fields: dict[str, float]


@dataclass
class TimeseriesResult:
    topic: str
    time_range: tuple[float, float]
    frames: list[FrameData] = field(default_factory=list)


@dataclass
class TopicIndex:
    bag_id: str
    topics: list[TopicInfo] = field(default_factory=list)
    duration: float = 0.0


class BagParser(ABC):
    """Abstract interface for bag file parsing.

    Self-developed topic system implementations should subclass this.
    """

    @abstractmethod
    async def get_index(self, bag_id: str) -> TopicIndex:
        """Return all topics in the bag with metadata."""
        ...

    @abstractmethod
    async def extract(self, bag_id: str, topic: str, fields: list[str],
                      time_range: tuple[float, float]) -> TimeseriesResult:
        """Extract time series data for a topic within a time window."""
        ...

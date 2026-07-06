"""Agent base class and tool-calling protocol."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, TypedDict


class ToolParamDef(TypedDict):
    type: str
    description: str
    enum: list[str] | None


class ToolDef(TypedDict):
    name: str
    description: str
    parameters: dict  # JSON Schema


@dataclass
class ToolCall:
    """A request to invoke an agent tool."""
    tool_name: str
    params: dict[str, Any]


@dataclass
class AgentResult:
    """Result returned by an agent tool execution."""
    agent_name: str
    tool_name: str
    result: dict[str, Any]
    confidence: float = 1.0
    metadata: dict[str, Any] = field(default_factory=dict)


class AgentBase(ABC):
    """Base class for all diagnostic agents.

    Each agent exposes a set of tools that the orchestrator can call.
    """

    def __init__(self, session):
        self.session = session

    @property
    @abstractmethod
    def agent_name(self) -> str:
        """Unique name for this agent."""
        ...

    @property
    @abstractmethod
    def tools(self) -> list[ToolDef]:
        """List of tools this agent provides."""
        ...

    @abstractmethod
    async def execute(self, tool_name: str, params: dict[str, Any]) -> AgentResult:
        """Execute a tool and return the result."""
        ...

    def _result(self, tool_name: str, data: dict, confidence: float = 1.0) -> AgentResult:
        """Convenience: create an AgentResult with agent_name prefilled."""
        return AgentResult(
            agent_name=self.agent_name,
            tool_name=tool_name,
            result=data,
            confidence=confidence,
        )

    def get_tool_schema(self) -> dict:
        """Return all tools as a single JSON Schema for LLM function calling."""
        return {
            "type": "function",
            "function": {
                "name": self.agent_name,
                "description": f"Agent: {self.agent_name}",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "tool_name": {
                            "type": "string",
                            "enum": [t["name"] for t in self.tools],
                            "description": "The tool to call",
                        },
                        "params": {
                            "type": "object",
                            "description": "Parameters for the selected tool",
                        },
                    },
                    "required": ["tool_name", "params"],
                },
            },
        }

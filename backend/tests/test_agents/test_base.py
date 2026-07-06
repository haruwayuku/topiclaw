"""Test agent base class."""

import pytest

from app.agents.base import AgentBase, AgentResult, ToolDef


class TestAgent(AgentBase):
    agent_name = "test_agent"

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {"name": "echo", "description": "Echo back params", "parameters": {"type": "object", "properties": {}}},
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        if tool_name == "echo":
            return self._result(tool_name, {"echo": params})
        raise ValueError(f"Unknown tool: {tool_name}")


@pytest.mark.asyncio
async def test_agent_execute():
    agent = TestAgent(session=None)
    result = await agent.execute("echo", {"hello": "world"})
    assert result.agent_name == "test_agent"
    assert result.tool_name == "echo"
    assert result.result == {"echo": {"hello": "world"}}


@pytest.mark.asyncio
async def test_agent_tool_schema():
    agent = TestAgent(session=None)
    schema = agent.get_tool_schema()
    assert "function" in schema
    assert "echo" in schema["function"]["parameters"]["properties"]["tool_name"]["enum"]

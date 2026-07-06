"""Topology Agent — queries the module-topic knowledge graph."""

from app.agents.base import AgentBase, AgentResult, ToolDef
from app.kg.graph import GraphTraversal
from app.kg.store import KGStore


class TopologyAgent(AgentBase):
    """Agent that queries the knowledge graph for module-topic topology."""

    agent_name = "topology_agent"

    def __init__(self, session):
        super().__init__(session)
        self._graph = GraphTraversal(session)
        self._store = KGStore(session)

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {
                "name": "get_upstream",
                "description": "Trace upstream data flow from a topic — find the publisher module and its input topics",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "topic_name": {"type": "string", "description": "The topic to trace upstream from"},
                    },
                    "required": ["topic_name"],
                },
            },
            {
                "name": "get_downstream",
                "description": "Find all downstream modules affected by a given module's published topics",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string", "description": "The module to analyze impact for"},
                    },
                    "required": ["module_name"],
                },
            },
            {
                "name": "find_path",
                "description": "Find the topic-dataflow path between two modules",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "from_module": {"type": "string"},
                        "to_module": {"type": "string"},
                    },
                    "required": ["from_module", "to_module"],
                },
            },
            {
                "name": "get_full_topology",
                "description": "Get the complete module-topic graph (nodes + edges) for visualization",
                "parameters": {"type": "object", "properties": {}},
            },
            {
                "name": "get_module_info",
                "description": "Get detailed information about a module including its published and subscribed topics",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string"},
                    },
                    "required": ["module_name"],
                },
            },
            {
                "name": "get_topic_info",
                "description": "Get detailed information about a topic including publisher, subscribers, and schema",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "topic_name": {"type": "string"},
                    },
                    "required": ["topic_name"],
                },
            },
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        if tool_name == "get_upstream":
            chain = await self._graph.upstream_trace(params["topic_name"])
            return self._result(tool_name, {"chain": chain})

        elif tool_name == "get_downstream":
            impact = await self._graph.downstream_impact(params["module_name"])
            return self._result(tool_name, {"module": params["module_name"], "impact": impact})

        elif tool_name == "find_path":
            path = await self._graph.find_path(params["from_module"], params["to_module"])
            if path is None:
                return self._result(tool_name, {"path": None, "found": False})
            return self._result(tool_name, {"path": path, "found": True})

        elif tool_name == "get_full_topology":
            topo = await self._graph.get_full_topology()
            return self._result(tool_name, topo)

        elif tool_name == "get_module_info":
            module = await self._store.get_module(params["module_name"])
            if module is None:
                return self._result(tool_name, {"error": f"Module '{params['module_name']}' not found"}, confidence=0.0)
            return self._result(tool_name, {
                "name": module.name,
                "version": module.version,
                "repo_url": module.repo_url,
                "code_path": module.code_path,
                "published_topics": [t.name for t in module.topics],
                "subscribed_topics": [t.name for t in module.subscriptions],
            })

        elif tool_name == "get_topic_info":
            topic = await self._store.get_topic(params["topic_name"])
            if topic is None:
                return self._result(tool_name, {"error": f"Topic '{params['topic_name']}' not found"}, confidence=0.0)
            return self._result(tool_name, {
                "name": topic.name,
                "msg_type": topic.msg_type,
                "qos_profile": topic.qos_profile,
                "publisher": topic.module.name if topic.module else None,
                "subscribers": [s.name for s in topic.subscribers],
                "schema_versions": [{"version": s.version, "fields": s.fields} for s in topic.schemas],
            })

        raise ValueError(f"Unknown tool: {tool_name}")

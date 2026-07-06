"""Code/Artifact Agent — interface + mock stub.

Self-developed artifact package parsing and module code analysis are NOT
implemented in MVP. This agent provides the tool interface and returns
placeholder results so the orchestrator can reference it.

Extension point: register per-module analyzers via `register_analyzer()`.
"""

from typing import Callable, Awaitable

from app.agents.base import AgentBase, AgentResult, ToolDef

ModuleAnalyzer = Callable[..., Awaitable[dict]]


class CodeArtifactAgent(AgentBase):
    """Agent for code/artifact analysis. Stub implementation for MVP.

    In production, this agent would:
    - Parse artifact package metadata.json to find code versions
    - Git checkout to the matching commit
    - Statically analyze module source code for topic pub/sub declarations
    - Extract data flow summaries: inputs -> processing -> outputs
    - Perform schema comparison between code definitions and bag data

    Per-module analyzers can be registered via `register_analyzer()` for
    modules whose code structure differs from the default pattern.
    """

    agent_name = "code_artifact"

    def __init__(self, session):
        super().__init__(session)
        self._analyzers: dict[str, ModuleAnalyzer] = {}

    def register_analyzer(self, module_name: str, analyzer: ModuleAnalyzer) -> None:
        """Register a per-module analyzer for code analysis.

        Args:
            module_name: The module this analyzer handles.
            analyzer: An async callable that takes (module_name, version, code_path)
                      and returns a dict with analysis results.
        """
        self._analyzers[module_name] = analyzer

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {
                "name": "get_dataflow_summary",
                "description": "Get a module's data flow summary: which topics it subscribes to (inputs), "
                               "how data flows internally, and what topics it publishes (outputs). "
                               "NOTE: Returns stub data in MVP.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string"},
                        "version": {"type": "string", "description": "Optional: specific version to analyze"},
                    },
                    "required": ["module_name"],
                },
            },
            {
                "name": "reverse_lookup",
                "description": "Given an artifact package ID, locate the corresponding code version "
                               "(git commit) for a module. NOTE: Returns stub data in MVP.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "package_id": {"type": "string"},
                        "module_name": {"type": "string"},
                    },
                    "required": ["package_id", "module_name"],
                },
            },
            {
                "name": "extract_topic_defs",
                "description": "Extract topic message/schema definitions from a module's source code. "
                               "NOTE: Returns stub data in MVP.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string"},
                    },
                    "required": ["module_name"],
                },
            },
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        module_name = params.get("module_name", "unknown")

        # Check for registered per-module analyzer
        if module_name in self._analyzers:
            analyzer = self._analyzers[module_name]
            data = await analyzer(**params)
            return self._result(tool_name, data)

        # Default stub behavior
        if tool_name == "get_dataflow_summary":
            return self._result(tool_name, {
                "module": module_name,
                "stub": True,
                "message": "Code analysis not implemented in MVP. Pluggable extension point.",
                "inputs": ["<topic_input_1>", "<topic_input_2>"],
                "outputs": ["<topic_output_1>"],
                "processing_steps": ["<step_1>", "<step_2>"],
            }, confidence=0.1)

        elif tool_name == "reverse_lookup":
            return self._result(tool_name, {
                "package_id": params.get("package_id", "unknown"),
                "module": module_name,
                "stub": True,
                "message": "Artifact package parsing not implemented in MVP.",
                "git_commit": "<unknown>",
                "version": "<unknown>",
            }, confidence=0.1)

        elif tool_name == "extract_topic_defs":
            return self._result(tool_name, {
                "module": module_name,
                "stub": True,
                "message": "Topic definition extraction not implemented in MVP.",
                "topics": [],
            }, confidence=0.1)

        raise ValueError(f"Unknown tool: {tool_name}")

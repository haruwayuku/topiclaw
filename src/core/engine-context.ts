// src/core/engine-context.ts
import { getDb } from "@/storage/db";
import { ToolRepo } from "@/storage/tool-repo";
import { SkillRepo } from "@/storage/skill-repo";
import { AgentTemplateRepo } from "@/storage/agent-template-repo";
import { RunRepo } from "@/storage/run-repo";
import { ToolRegistry } from "@/core/tools/registry";
import { AgentFactory } from "@/core/agent/factory";
import { AgentManager } from "@/core/agent/manager";
import { WorkflowEngine } from "@/core/workflow/engine";

let _engine: WorkflowEngine | null = null;
let _agentManager: AgentManager | null = null;

export function getEngineContext() {
  if (_engine) return { engine: _engine, agentManager: _agentManager! };

  const db = getDb();
  const toolRepo = new ToolRepo(db);
  const toolRegistry = new ToolRegistry(toolRepo);
  const agentFactory = new AgentFactory();
  _agentManager = new AgentManager(agentFactory);
  _engine = new WorkflowEngine(
    _agentManager,
    toolRegistry,
    new SkillRepo(db),
    new AgentTemplateRepo(db),
    new RunRepo(db),
  );

  return { engine: _engine, agentManager: _agentManager };
}

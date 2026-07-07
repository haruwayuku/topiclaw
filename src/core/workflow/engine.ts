import type { Workflow, DAGNode } from "@/core/types";
import { validateWorkflow } from "./validator";
import { topologicalSort, getDependencies } from "./scheduler";
import { createWorkspace } from "../agent/workspace";
import { AgentManager } from "../agent/manager";
import { ToolRegistry } from "../tools/registry";
import type { SkillRepo } from "@/storage/skill-repo";
import type { AgentTemplateRepo } from "@/storage/agent-template-repo";
import type { RunRepo } from "@/storage/run-repo";

export type EngineEventType = "node_started" | "node_completed" | "node_failed" | "agent_message" | "tool_execution";
export type EngineEventCallback = (type: EngineEventType, data: Record<string, unknown>) => void;

export class WorkflowEngine {
  constructor(
    private agentManager: AgentManager,
    private toolRegistry: ToolRegistry,
    private skillRepo: SkillRepo,
    private templateRepo: AgentTemplateRepo,
    private runRepo: RunRepo,
  ) {}

  async execute(
    runId: string,
    workflow: Workflow,
    input: Record<string, unknown>,
    onEvent: EngineEventCallback,
  ): Promise<Record<string, unknown>> {
    const validation = validateWorkflow(workflow);
    if (!validation.valid) {
      await this.runRepo.updateRunStatus(runId, "failed", { error: validation.errors.join("; ") });
      throw new Error(`Invalid workflow: ${validation.errors.join("; ")}`);
    }

    const { workspaceDir, cleanup } = createWorkspace(runId);

    try {
      const levels = topologicalSort(workflow);
      const nodeOutputs = new Map<string, Record<string, unknown>>();
      const nodeMap = new Map(workflow.nodes.map(n => [n.id, n]));

      for (const level of levels) {
        const promises = level.map(async (nodeId) => {
          const node = nodeMap.get(nodeId)!;
          const nrId = await this.runRepo.createNodeRun(runId, {
            nodeId, status: "running", input: {}, output: {}, attempt: 1,
          });
          await this.runRepo.updateNodeRun(nrId, { status: "running", startedAt: new Date() });
          onEvent("node_started", { runId, nodeId, nodeRunId: nrId });

          try {
            const nodeResult = await this.executeNode(
              node, workflow, input, nodeOutputs, workspaceDir, onEvent,
            );
            nodeOutputs.set(nodeId, nodeResult);
            await this.runRepo.updateNodeRun(nrId, { status: "completed", output: nodeResult, completedAt: new Date() });
            onEvent("node_completed", { runId, nodeId, nodeRunId: nrId, output: nodeResult });
          } catch (err: any) {
            const strategy = node.failureStrategy || "stop";
            await this.runRepo.updateNodeRun(nrId, { status: "failed", error: err.message, completedAt: new Date() });
            onEvent("node_failed", { runId, nodeId, nodeRunId: nrId, error: err.message });
            if (strategy === "stop") throw err;
            if (strategy === "skip") {
              await this.runRepo.updateNodeRun(nrId, { status: "skipped" });
              nodeOutputs.set(nodeId, { skipped: true });
            }
          }
        });
        await Promise.all(promises);
      }

      const lastLevel = levels[levels.length - 1];
      const finalOutput: Record<string, unknown> = {};
      for (const nodeId of lastLevel) {
        Object.assign(finalOutput, nodeOutputs.get(nodeId) || {});
      }

      await this.runRepo.updateRunStatus(runId, "completed", finalOutput);
      return finalOutput;
    } catch (err: any) {
      await this.runRepo.updateRunStatus(runId, "failed", { error: err.message });
      throw err;
    } finally {
      cleanup();
    }
  }

  private async executeNode(
    node: DAGNode,
    workflow: Workflow,
    workflowInput: Record<string, unknown>,
    nodeOutputs: Map<string, Record<string, unknown>>,
    workspaceDir: string,
    onEvent: EngineEventCallback,
  ): Promise<Record<string, unknown>> {
    const upstreamIds = getDependencies(node.id, workflow);
    const resolvedInput: Record<string, unknown> = { ...workflowInput };
    for (const upId of upstreamIds) {
      Object.assign(resolvedInput, nodeOutputs.get(upId) || {});
    }

    if (node.type !== "agent") {
      return { ...resolvedInput, _nodeId: node.id, _nodeType: node.type };
    }

    const template = await this.templateRepo.getById(node.agentTemplateId!);
    if (!template) throw new Error(`AgentTemplate "${node.agentTemplateId}" not found`);

    const allToolIds = [...(template.defaultTools || []), ...(node.toolIds || [])];
    await this.toolRegistry.loadTools(allToolIds);
    const tools = this.toolRegistry.getAllTools();

    const skills = [];
    for (const skillId of node.skillIds || []) {
      const skill = await this.skillRepo.getById(skillId);
      if (skill) skills.push(skill);
    }

    const { id: poolId, session } = await this.agentManager.acquire(template, tools, skills, workspaceDir);

    const unsubscribe = session.subscribe((event: any) => {
      if (event.type === "message_update" && event.assistantMessageEvent?.type === "text_delta") {
        onEvent("agent_message", { nodeId: node.id, delta: event.assistantMessageEvent.delta });
      }
      if (event.type === "tool_execution_start") {
        onEvent("tool_execution", { nodeId: node.id, toolName: event.toolName, phase: "start" });
      }
    });

    try {
      const inputStr = JSON.stringify(resolvedInput, null, 2);
      const promptText = `Complete the following task using available tools.\n\n## Context\n\`\`\`json\n${inputStr}\n\`\`\`\n\n## Node\n${node.label}`;
      await session.prompt(promptText);
      await session.agent.waitForIdle();

      const messages = session.agent.state.messages;
      const lastAssistantMsg = [...messages].reverse().find((m: any) => m.role === "assistant");
      const resultText = lastAssistantMsg && typeof lastAssistantMsg.content === "string"
        ? lastAssistantMsg.content
        : JSON.stringify(lastAssistantMsg?.content || {});
      return { result: resultText, ...resolvedInput };
    } finally {
      unsubscribe();
      this.agentManager.release(poolId);
    }
  }
}

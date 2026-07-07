import { describe, it, expect, beforeEach, vi } from "vitest";
import { WorkflowEngine } from "@/core/workflow/engine";
import type { Workflow } from "@/core/types";

describe("WorkflowEngine", () => {
  let engine: WorkflowEngine;
  let events: any[];

  const mockAgentManager = {
    acquire: vi.fn(),
    release: vi.fn(),
    destroyAll: vi.fn(),
    getStats: () => ({ active: 0, idle: 0, total: 0, maxSize: 5 }),
    trackAcquired: vi.fn(),
  };
  const mockToolRegistry = {
    loadTools: vi.fn(),
    registerBuiltIn: vi.fn(),
    getTool: vi.fn(),
    getAllTools: vi.fn().mockReturnValue([]),
  };
  const mockSkillRepo = { getById: vi.fn().mockResolvedValue(null) } as any;
  const mockTemplateRepo = {
    getById: vi.fn().mockResolvedValue({
      id: "t1", name: "Test", systemPrompt: "You are helpful.",
      provider: "anthropic", modelId: "claude-sonnet-4-5",
      thinkingLevel: "off", defaultTools: ["read"],
      settings: { compactionEnabled: false, retryEnabled: false, maxRetries: 0, idleTTL: 600 },
      shared: false,
    }),
  } as any;
  const mockRunRepo = {
    updateRunStatus: vi.fn(),
    createNodeRun: vi.fn().mockResolvedValue("nr-id"),
    updateNodeRun: vi.fn(),
  } as any;

  const sampleWf: Workflow = {
    id: "wf1", name: "Test", description: "", version: 1,
    nodes: [
      { id: "n1", label: "Agent 1", type: "agent", agentTemplateId: "t1", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" },
    ],
    edges: [],
    triggers: ["manual"],
    createdAt: new Date(), updatedAt: new Date(),
  };

  beforeEach(() => {
    events = [];
    engine = new WorkflowEngine(
      mockAgentManager as any, mockToolRegistry as any,
      mockSkillRepo, mockTemplateRepo, mockRunRepo,
    );
    vi.clearAllMocks();
  });

  it("executes a single-node workflow", async () => {
    const mockSession = {
      sessionId: "s1", dispose: vi.fn(),
      subscribe: vi.fn(() => () => {}),
      prompt: vi.fn().mockImplementation(async () => {}),
      steer: vi.fn(), followUp: vi.fn(), compact: vi.fn(), abort: vi.fn(),
      abortCompaction: () => {}, setModel: async () => {}, setThinkingLevel: () => {},
      cycleModel: async () => undefined, cycleThinkingLevel: () => undefined,
      navigateTree: async () => ({ cancelled: false }),
      sessionFile: undefined,
      agent: { state: { messages: [{ role: "assistant", content: "Done" }], model: undefined, thinkingLevel: "off" as const, systemPrompt: "", tools: [], streamingMessage: undefined, errorMessage: undefined }, waitForIdle: async () => {} },
      model: undefined, thinkingLevel: "off" as const, messages: [], isStreaming: false,
    };

    mockAgentManager.acquire.mockResolvedValue({ id: "pool-id", session: mockSession });

    await engine.execute("run-1", sampleWf, { input: "hello" }, (type, data) => {
      events.push({ type, data });
    });

    expect(mockAgentManager.acquire).toHaveBeenCalled();
    expect(mockRunRepo.createNodeRun).toHaveBeenCalled();
    expect(mockRunRepo.updateNodeRun).toHaveBeenCalledWith("nr-id", expect.objectContaining({ status: "completed" }));
  });

  it("rejects invalid workflow", async () => {
    const invalidWf: Workflow = { ...sampleWf, nodes: [] };
    await expect(
      engine.execute("run-1", invalidWf, {}, () => {})
    ).rejects.toThrow("at least one node");
  });
});

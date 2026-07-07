import { describe, it, expect, beforeEach } from "vitest";
import { AgentManager } from "@/core/agent/manager";
import { AgentFactory } from "@/core/agent/factory";

describe("AgentManager", () => {
  let manager: AgentManager;

  beforeEach(() => {
    manager = new AgentManager(new AgentFactory(), { maxSize: 3, idleTTL: 600 });
  });

  it("getStats returns initial state", () => {
    const stats = manager.getStats();
    expect(stats).toEqual({ active: 0, idle: 0, total: 0, maxSize: 3 });
  });

  it("acquire and release updates stats (mock session)", async () => {
    const mockSession = {
      sessionId: "s1",
      dispose: () => {},
      waitForIdle: async () => {},
      prompt: async () => {},
      subscribe: () => () => {},
      steer: async () => {},
      followUp: async () => {},
      compact: async () => {},
      abort: async () => {},
      abortCompaction: () => {},
      setModel: async () => {},
      setThinkingLevel: () => {},
      cycleModel: async () => undefined,
      cycleThinkingLevel: () => undefined,
      navigateTree: async () => ({ cancelled: false }),
      sessionFile: undefined,
      agent: { state: { messages: [], model: undefined, thinkingLevel: "off" as const, systemPrompt: "", tools: [], streamingMessage: undefined, errorMessage: undefined } },
      model: undefined,
      thinkingLevel: "off" as const,
      messages: [],
      isStreaming: false,
    };

    const id = manager.trackAcquired("t1", mockSession as any);
    expect(manager.getStats().active).toBe(1);

    manager.release(id);
    expect(manager.getStats().active).toBe(0);
    expect(manager.getStats().idle).toBe(1);
  });
});

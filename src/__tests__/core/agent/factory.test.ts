import { describe, it, expect } from "vitest";
import { AgentFactory } from "@/core/agent/factory";
import type { AgentTemplate, ToolDefinition } from "@/core/types";

const skipIfNoKey = () => !process.env.ANTHROPIC_API_KEY;

const sampleTemplate: AgentTemplate = {
  id: "t1", name: "Test Agent", description: "",
  systemPrompt: "You are a helpful assistant. Be concise.",
  provider: "anthropic", modelId: "claude-sonnet-4-5",
  thinkingLevel: "off",
  defaultTools: ["read"],
  settings: { compactionEnabled: false, retryEnabled: false, maxRetries: 0, idleTTL: 600 },
  shared: false,
};

describe("AgentFactory", () => {
  const factory = new AgentFactory();
  const skip = skipIfNoKey();

  (skip ? it.skip : it)("creates a session and responds to a prompt", async () => {
    const tools: ToolDefinition[] = [
      { id: "t1", name: "read", description: "Read file", type: "system", system: { action: "read" }, parameters: {}, shared: true },
    ];

    const session = await factory.createSession(sampleTemplate, tools, [], "/tmp/test-workspace");
    expect(session).toBeDefined();
    expect(session.sessionId).toBeTruthy();

    let responseText = "";
    session.subscribe((event: any) => {
      if (event.type === "message_update" && event.assistantMessageEvent?.type === "text_delta") {
        responseText += event.assistantMessageEvent.delta;
      }
    });

    await session.prompt("Say 'hello world' and nothing else.");
    expect(responseText.toLowerCase()).toContain("hello");
    session.dispose();
  }, 30000);

  (skip ? it.skip : it)("session has correct model and thinking level", async () => {
    const session = await factory.createSession(sampleTemplate, [], [], "/tmp/test-ws2");
    expect(session.model?.id).toContain("claude");
    expect(session.thinkingLevel).toBe("off");
    session.dispose();
  }, 15000);
});

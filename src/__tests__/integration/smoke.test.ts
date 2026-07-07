// src/__tests__/integration/smoke.test.ts
import { describe, it, expect } from "vitest";

const BASE = "http://localhost:3000";
const skipIfNoKey = !process.env.ANTHROPIC_API_KEY;

describe("Integration Smoke Test", () => {
  let templateId: string;
  let workflowId: string;

  (skipIfNoKey ? it.skip : it)("full workflow lifecycle", async () => {
    // 1. Create agent template
    const tRes = await fetch(`${BASE}/api/agent-templates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Smoke Test Agent",
        systemPrompt: "You are a helpful assistant. Reply with exactly: SMOKE_TEST_OK",
        provider: "anthropic",
        modelId: "claude-sonnet-4-5",
        thinkingLevel: "off",
        defaultTools: [],
      }),
    });
    expect(tRes.status).toBe(201);
    const template = await tRes.json();
    templateId = template.id;

    // 2. Create workflow
    const wRes = await fetch(`${BASE}/api/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Smoke Test Flow",
        nodes: [{
          id: "n1", label: "Test", type: "agent",
          agentTemplateId: templateId,
          inputMapping: {}, outputMapping: {},
          timeout: 60, retryCount: 0, failureStrategy: "stop",
        }],
        edges: [],
      }),
    });
    expect(wRes.status).toBe(201);
    const wf = await wRes.json();
    workflowId = wf.id;

    // 3. Trigger run
    const rRes = await fetch(`${BASE}/api/runs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId, input: { task: "test" } }),
    });
    expect(rRes.status).toBe(202);
    const { runId } = await rRes.json();

    // 4. Poll for completion
    let status = "running";
    let attempts = 0;
    while ((status === "running" || status === "pending") && attempts < 60) {
      await new Promise(r => setTimeout(r, 2000));
      const sRes = await fetch(`${BASE}/api/runs/${runId}`);
      const run = await sRes.json();
      status = run.status;
      attempts++;
    }

    expect(status).toBe("completed");
    console.log("Smoke test passed. Run:", runId);
  }, 120000);
});

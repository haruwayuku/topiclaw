import { describe, it, expect, beforeEach } from "vitest";
import { ToolRegistry } from "@/core/tools/registry";
import type { ToolDefinition } from "@/core/types";

const mockRepo = {
  async getById(id: string): Promise<ToolDefinition | null> {
    const tools: Record<string, ToolDefinition> = {
      "t1": { id: "t1", name: "read_file", description: "Read", type: "system", system: { action: "read" }, parameters: {}, shared: true },
      "t2": { id: "t2", name: "fetch_api", description: "Fetch", type: "api", api: { method: "GET", url: "https://example.com", timeout: 30 }, parameters: {}, shared: true },
    };
    return tools[id] || null;
  },
  async getByName(_name: string): Promise<ToolDefinition | null> {
    return null;
  },
};

describe("ToolRegistry", () => {
  let registry: ToolRegistry;

  beforeEach(() => { registry = new ToolRegistry(mockRepo as any); });

  it("loads tools by IDs", async () => {
    await registry.loadTools(["t1"]);
    expect(registry.getTool("read_file")).not.toBeNull();
  });

  it("loads multiple tools", async () => {
    await registry.loadTools(["t1", "t2"]);
    expect(registry.getTool("read_file")).not.toBeNull();
    expect(registry.getTool("fetch_api")).not.toBeNull();
    expect(registry.getAllTools()).toHaveLength(2);
  });

  it("skips non-existent tool IDs", async () => {
    await registry.loadTools(["t1", "nonexistent"]);
    expect(registry.getAllTools()).toHaveLength(1);
  });

  it("registers a built-in tool", () => {
    const tool: ToolDefinition = { id: "builtin", name: "bash", description: "Bash", type: "system", system: { action: "bash" }, parameters: {}, shared: true };
    registry.registerBuiltIn("bash", tool);
    expect(registry.getTool("bash")).not.toBeNull();
  });

  it("getTool returns null for unregistered tool", () => {
    expect(registry.getTool("unknown")).toBeNull();
  });
});

import { describe, it, expect } from "vitest";
import { createSystemToolDefs } from "@/core/tools/system-tools";

describe("System Tools", () => {
  it("creates definitions for all built-in system tools", () => {
    const tools = createSystemToolDefs("/tmp/test-workspace");
    const names = tools.map(t => t.name);
    expect(names).toContain("read");
    expect(names).toContain("write");
    expect(names).toContain("edit");
    expect(names).toContain("bash");
    expect(names).toContain("fetch");
    expect(tools).toHaveLength(5);
  });

  it("each tool has required fields", () => {
    for (const tool of createSystemToolDefs("/tmp/ws")) {
      expect(tool.id).toBeTruthy();
      expect(tool.name).toBeTruthy();
      expect(tool.type).toBe("system");
      expect(tool.system).toBeTruthy();
      expect(tool.parameters).toBeTruthy();
    }
  });
});

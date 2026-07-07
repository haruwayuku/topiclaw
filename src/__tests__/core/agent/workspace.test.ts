import { describe, it, expect, afterEach } from "vitest";
import { createWorkspace, getWorkspaceDir } from "@/core/agent/workspace";
import fs from "fs";

describe("Workspace Isolation", () => {
  const runId = "test-run-001";
  let cleanupFn: () => void;

  afterEach(() => {
    if (cleanupFn) cleanupFn();
  });

  it("creates workspace and logs directories", () => {
    const { workspaceDir, logsDir, cleanup } = createWorkspace(runId);
    cleanupFn = cleanup;
    expect(fs.existsSync(workspaceDir)).toBe(true);
    expect(fs.existsSync(logsDir)).toBe(true);
    expect(workspaceDir).toContain(runId);
    expect(logsDir).toContain(runId);
  });

  it("getWorkspaceDir returns the parent of workspaceDir", () => {
    const { workspaceDir } = createWorkspace(runId);
    cleanupFn = () => {};
    const parent = workspaceDir.substring(0, workspaceDir.lastIndexOf("/"));
    expect(getWorkspaceDir(runId)).toBe(parent);
  });

  it("cleanup removes the directories", () => {
    const { cleanup } = createWorkspace(runId);
    cleanup();
    expect(fs.existsSync(getWorkspaceDir(runId))).toBe(false);
  });
});

import fs from "fs";
import path from "path";
import os from "os";

const BASE_DIR = path.join(os.tmpdir(), "workflow-runs");

export function getWorkspaceDir(runId: string): string {
  return path.join(BASE_DIR, runId);
}

export function createWorkspace(runId: string) {
  const runDir = getWorkspaceDir(runId);
  const workspaceDir = path.join(runDir, "workspace");
  const logsDir = path.join(runDir, "logs");

  fs.mkdirSync(workspaceDir, { recursive: true });
  fs.mkdirSync(logsDir, { recursive: true });

  const cleanup = () => {
    fs.rmSync(runDir, { recursive: true, force: true });
  };

  return { workspaceDir, logsDir, cleanup };
}

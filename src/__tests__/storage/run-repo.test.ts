import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/storage/schema";
import { RunRepo } from "@/storage/run-repo";
import { v4 as uuid } from "uuid";
import type { WorkflowRun, NodeRun } from "@/core/types";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS workflow_runs (
      id TEXT PRIMARY KEY, workflow_id TEXT NOT NULL, workflow_version INTEGER NOT NULL,
      trigger TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
      input TEXT NOT NULL DEFAULT '{}', output TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL, completed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS node_runs (
      id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES workflow_runs(id) ON DELETE CASCADE,
      node_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
      input TEXT NOT NULL DEFAULT '{}', output TEXT, error TEXT,
      session_id TEXT, attempt INTEGER NOT NULL DEFAULT 1,
      started_at TEXT, completed_at TEXT
    );
  `);
  return drizzle(sqlite, { schema });
}

const sampleRun: WorkflowRun = {
  id: uuid(), workflowId: "wf1", workflowVersion: 1,
  trigger: "manual", status: "pending", input: { message: "hello" },
  nodeRuns: [], createdAt: new Date(), updatedAt: new Date(),
};

describe("RunRepo", () => {
  let db: ReturnType<typeof drizzle>;
  let repo: RunRepo;
  beforeEach(() => { db = createTestDb(); repo = new RunRepo(db); });

  it("creates and retrieves a run", async () => {
    await repo.createRun(sampleRun);
    const r = await repo.getRun(sampleRun.id);
    expect(r).not.toBeNull();
    expect(r!.status).toBe("pending");
    expect(r!.input.message).toBe("hello");
  });

  it("updates run status", async () => {
    await repo.createRun(sampleRun);
    await repo.updateRunStatus(sampleRun.id, "running");
    expect((await repo.getRun(sampleRun.id))!.status).toBe("running");
  });

  it("lists runs filtered by workflowId", async () => {
    await repo.createRun(sampleRun);
    await repo.createRun({ ...sampleRun, id: uuid(), workflowId: "wf2" });
    expect(await repo.listRuns("wf1")).toHaveLength(1);
    expect(await repo.listRuns()).toHaveLength(2);
  });

  it("creates and retrieves node runs", async () => {
    await repo.createRun(sampleRun);
    const nr: NodeRun = { nodeId: "n1", status: "pending", input: {}, output: {}, attempt: 1 };
    const nrId = await repo.createNodeRun(sampleRun.id, nr);
    await repo.updateNodeRun(nrId, { status: "completed", output: { result: "ok" } });
    const f = await repo.getNodeRun(nrId);
    expect(f!.status).toBe("completed");
    expect((f!.output as any).result).toBe("ok");
  });

  it("gets node runs by run id", async () => {
    await repo.createRun(sampleRun);
    await repo.createNodeRun(sampleRun.id, { nodeId: "n1", status: "pending", input: {}, output: {}, attempt: 1 });
    await repo.createNodeRun(sampleRun.id, { nodeId: "n2", status: "pending", input: {}, output: {}, attempt: 1 });
    expect(await repo.getNodeRunsByRunId(sampleRun.id)).toHaveLength(2);
  });
});

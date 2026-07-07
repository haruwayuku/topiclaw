import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/storage/schema";
import { WorkflowRepo } from "@/storage/workflow-repo";
import { v4 as uuid } from "uuid";
import type { Workflow } from "@/core/types";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      version INTEGER NOT NULL DEFAULT 1, nodes TEXT NOT NULL DEFAULT '[]',
      edges TEXT NOT NULL DEFAULT '[]', triggers TEXT NOT NULL DEFAULT '["manual"]',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  return drizzle(sqlite, { schema });
}

const sampleWorkflow: Workflow = {
  id: uuid(),
  name: "Test Flow",
  description: "A test workflow",
  version: 1,
  nodes: [{ id: "n1", label: "Agent 1", type: "agent", agentTemplateId: "t1", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" }],
  edges: [],
  triggers: ["manual"],
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("WorkflowRepo", () => {
  let db: ReturnType<typeof drizzle>;
  let repo: WorkflowRepo;

  beforeEach(() => {
    db = createTestDb();
    repo = new WorkflowRepo(db);
  });

  it("creates and retrieves a workflow", async () => {
    await repo.create(sampleWorkflow);
    const result = await repo.getById(sampleWorkflow.id);
    expect(result).not.toBeNull();
    expect(result!.name).toBe("Test Flow");
    expect(result!.nodes).toHaveLength(1);
  });

  it("lists all workflows", async () => {
    const wf2 = { ...sampleWorkflow, id: uuid(), name: "Flow 2" };
    await repo.create(sampleWorkflow);
    await repo.create(wf2);
    const list = await repo.list();
    expect(list).toHaveLength(2);
  });

  it("updates a workflow", async () => {
    await repo.create(sampleWorkflow);
    await repo.update(sampleWorkflow.id, { name: "Updated Flow" });
    const result = await repo.getById(sampleWorkflow.id);
    expect(result!.name).toBe("Updated Flow");
  });

  it("deletes a workflow", async () => {
    await repo.create(sampleWorkflow);
    await repo.delete(sampleWorkflow.id);
    const result = await repo.getById(sampleWorkflow.id);
    expect(result).toBeNull();
  });

  it("returns null for non-existent workflow", async () => {
    const result = await repo.getById("nonexistent");
    expect(result).toBeNull();
  });
});

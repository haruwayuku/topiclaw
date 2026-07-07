import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/storage/schema";
import { ToolRepo } from "@/storage/tool-repo";
import { v4 as uuid } from "uuid";
import type { ToolDefinition } from "@/core/types";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS tool_definitions (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL, system_config TEXT, api_config TEXT,
      parameters TEXT NOT NULL DEFAULT '{}', shared INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  return drizzle(sqlite, { schema });
}

const sampleTool: ToolDefinition = {
  id: uuid(), name: "read_file", description: "Read a file",
  type: "system", system: { action: "read" },
  parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
  shared: true,
};

describe("ToolRepo", () => {
  let db: ReturnType<typeof drizzle>;
  let repo: ToolRepo;

  beforeEach(() => { db = createTestDb(); repo = new ToolRepo(db); });

  it("creates and retrieves a tool", async () => {
    await repo.create(sampleTool);
    const r = await repo.getById(sampleTool.id);
    expect(r).not.toBeNull();
    expect(r!.type).toBe("system");
    expect(r!.system!.action).toBe("read");
  });

  it("finds tool by name", async () => {
    await repo.create(sampleTool);
    const r = await repo.getByName("read_file");
    expect(r).not.toBeNull();
  });

  it("lists all tools", async () => {
    await repo.create(sampleTool);
    await repo.create({ ...sampleTool, id: uuid(), name: "write_file", system: { action: "write" } });
    expect(await repo.list()).toHaveLength(2);
  });

  it("deletes a tool", async () => {
    await repo.create(sampleTool);
    await repo.delete(sampleTool.id);
    expect(await repo.getById(sampleTool.id)).toBeNull();
  });
});

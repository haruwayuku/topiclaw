import { describe, it, expect, beforeAll, afterAll } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { agentTemplates } from "@/storage/schema";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";

const sqlite = new Database(":memory:");
const db = drizzle(sqlite);

describe("Database Schema", () => {
  beforeAll(() => {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS agent_templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        system_prompt TEXT NOT NULL DEFAULT '',
        provider TEXT NOT NULL,
        model_id TEXT NOT NULL,
        thinking_level TEXT NOT NULL DEFAULT 'off',
        default_tools TEXT NOT NULL DEFAULT '[]',
        settings TEXT NOT NULL DEFAULT '{}',
        shared INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  });

  it("can insert and query an agent template", async () => {
    const id = uuid();
    await db.insert(agentTemplates).values({
      id,
      name: "Test Template",
      provider: "anthropic",
      modelId: "claude-sonnet-4-5",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const results = await db.select().from(agentTemplates).where(eq(agentTemplates.id, id));
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe("Test Template");
  });

  afterAll(() => {
    sqlite.close();
  });
});

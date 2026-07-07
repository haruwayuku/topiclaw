import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/storage/schema";
import { AgentTemplateRepo } from "@/storage/agent-template-repo";
import { v4 as uuid } from "uuid";
import type { AgentTemplate } from "@/core/types";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS agent_templates (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      system_prompt TEXT NOT NULL DEFAULT '', provider TEXT NOT NULL,
      model_id TEXT NOT NULL, thinking_level TEXT NOT NULL DEFAULT 'off',
      default_tools TEXT NOT NULL DEFAULT '[]', settings TEXT NOT NULL DEFAULT '{}',
      shared INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  return drizzle(sqlite, { schema });
}

const sampleTemplate: AgentTemplate = {
  id: uuid(), name: "Code Reviewer", description: "Reviews code",
  systemPrompt: "You are a code reviewer.", provider: "anthropic",
  modelId: "claude-sonnet-4-5", thinkingLevel: "medium",
  defaultTools: ["read", "bash"], settings: { compactionEnabled: true, retryEnabled: true, maxRetries: 2, idleTTL: 600 },
  shared: false,
};

describe("AgentTemplateRepo", () => {
  let db: ReturnType<typeof drizzle>;
  let repo: AgentTemplateRepo;

  beforeEach(() => {
    db = createTestDb();
    repo = new AgentTemplateRepo(db);
  });

  it("creates and retrieves a template", async () => {
    await repo.create(sampleTemplate);
    const result = await repo.getById(sampleTemplate.id);
    expect(result).not.toBeNull();
    expect(result!.name).toBe("Code Reviewer");
    expect(result!.settings.maxRetries).toBe(2);
  });

  it("lists templates", async () => {
    await repo.create(sampleTemplate);
    const t2 = { ...sampleTemplate, id: uuid(), name: "Writer" };
    await repo.create(t2);
    const list = await repo.list();
    expect(list).toHaveLength(2);
  });

  it("updates a template", async () => {
    await repo.create(sampleTemplate);
    await repo.update(sampleTemplate.id, { name: "Updated Reviewer" });
    const result = await repo.getById(sampleTemplate.id);
    expect(result!.name).toBe("Updated Reviewer");
  });

  it("deletes a template", async () => {
    await repo.create(sampleTemplate);
    await repo.delete(sampleTemplate.id);
    expect(await repo.getById(sampleTemplate.id)).toBeNull();
  });
});


import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/storage/schema";
import { SkillRepo } from "@/storage/skill-repo";
import { v4 as uuid } from "uuid";
import type { Skill } from "@/core/types";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      markdown_content TEXT NOT NULL DEFAULT '', bind_tool_ids TEXT NOT NULL DEFAULT '[]',
      shared INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  return drizzle(sqlite, { schema });
}

const sampleSkill: Skill = {
  id: uuid(), name: "code-review", description: "Code review skill",
  markdownContent: "# Code Review\n\nReview code for bugs.",
  bindToolIds: ["t1", "t2"], shared: true,
};

describe("SkillRepo", () => {
  let db: ReturnType<typeof drizzle>;
  let repo: SkillRepo;
  beforeEach(() => { db = createTestDb(); repo = new SkillRepo(db); });

  it("creates and retrieves a skill", async () => {
    await repo.create(sampleSkill);
    const r = await repo.getById(sampleSkill.id);
    expect(r).not.toBeNull();
    expect(r!.name).toBe("code-review");
    expect(r!.bindToolIds).toEqual(["t1", "t2"]);
  });

  it("lists all skills", async () => {
    await repo.create(sampleSkill);
    await repo.create({ ...sampleSkill, id: uuid(), name: "deploy" });
    expect(await repo.list()).toHaveLength(2);
  });

  it("updates a skill", async () => {
    await repo.create(sampleSkill);
    await repo.update(sampleSkill.id, { markdownContent: "# Updated" });
    const r = await repo.getById(sampleSkill.id);
    expect(r!.markdownContent).toBe("# Updated");
  });

  it("deletes a skill", async () => {
    await repo.create(sampleSkill);
    await repo.delete(sampleSkill.id);
    expect(await repo.getById(sampleSkill.id)).toBeNull();
  });
});

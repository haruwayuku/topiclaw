import { eq } from "drizzle-orm";
import { skills } from "./schema";
import type { Skill } from "@/core/types";

export class SkillRepo {
  constructor(private db: any) {}

  async create(s: Skill): Promise<void> {
    await this.db.insert(skills).values({
      id: s.id, name: s.name, description: s.description,
      markdownContent: s.markdownContent,
      bindToolIds: JSON.stringify(s.bindToolIds),
      shared: s.shared,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  async getById(id: string): Promise<Skill | null> {
    const rows = await this.db.select().from(skills).where(eq(skills.id, id));
    if (rows.length === 0) return null;
    return this.rowToSkill(rows[0]);
  }

  async list(): Promise<Skill[]> {
    const rows = await this.db.select().from(skills).all();
    return rows.map((r: any) => this.rowToSkill(r));
  }

  async update(id: string, partial: Partial<Pick<Skill, "name" | "description" | "markdownContent" | "bindToolIds">>): Promise<void> {
    const values: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (partial.name !== undefined) values.name = partial.name;
    if (partial.description !== undefined) values.description = partial.description;
    if (partial.markdownContent !== undefined) values.markdownContent = partial.markdownContent;
    if (partial.bindToolIds !== undefined) values.bindToolIds = JSON.stringify(partial.bindToolIds);
    await this.db.update(skills).set(values).where(eq(skills.id, id));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(skills).where(eq(skills.id, id));
  }

  private rowToSkill(row: any): Skill {
    return {
      id: row.id, name: row.name, description: row.description,
      markdownContent: row.markdownContent,
      bindToolIds: JSON.parse(row.bindToolIds as string),
      shared: Boolean(row.shared),
    };
  }
}

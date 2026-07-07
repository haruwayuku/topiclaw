import { eq } from "drizzle-orm";
import { agentTemplates } from "./schema";
import type { AgentTemplate } from "@/core/types";

export class AgentTemplateRepo {
  constructor(private db: any) {}

  async create(t: AgentTemplate): Promise<void> {
    await this.db.insert(agentTemplates).values({
      id: t.id, name: t.name, description: t.description,
      systemPrompt: t.systemPrompt, provider: t.provider,
      modelId: t.modelId, thinkingLevel: t.thinkingLevel,
      defaultTools: JSON.stringify(t.defaultTools),
      settings: JSON.stringify(t.settings),
      shared: t.shared,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  async getById(id: string): Promise<AgentTemplate | null> {
    const rows = await this.db.select().from(agentTemplates).where(eq(agentTemplates.id, id));
    if (rows.length === 0) return null;
    return this.rowToTemplate(rows[0]);
  }

  async list(): Promise<AgentTemplate[]> {
    const rows = await this.db.select().from(agentTemplates).all();
    return rows.map((r: any) => this.rowToTemplate(r));
  }

  async update(id: string, partial: Partial<Pick<AgentTemplate, "name" | "description" | "systemPrompt" | "provider" | "modelId" | "thinkingLevel" | "defaultTools" | "settings">>): Promise<void> {
    const values: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (partial.name !== undefined) values.name = partial.name;
    if (partial.description !== undefined) values.description = partial.description;
    if (partial.systemPrompt !== undefined) values.systemPrompt = partial.systemPrompt;
    if (partial.provider !== undefined) values.provider = partial.provider;
    if (partial.modelId !== undefined) values.modelId = partial.modelId;
    if (partial.thinkingLevel !== undefined) values.thinkingLevel = partial.thinkingLevel;
    if (partial.defaultTools !== undefined) values.defaultTools = JSON.stringify(partial.defaultTools);
    if (partial.settings !== undefined) values.settings = JSON.stringify(partial.settings);
    await this.db.update(agentTemplates).set(values).where(eq(agentTemplates.id, id));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(agentTemplates).where(eq(agentTemplates.id, id));
  }

  private rowToTemplate(row: any): AgentTemplate {
    return {
      id: row.id, name: row.name, description: row.description,
      systemPrompt: row.systemPrompt, provider: row.provider,
      modelId: row.modelId, thinkingLevel: row.thinkingLevel,
      defaultTools: JSON.parse(row.defaultTools as string),
      settings: JSON.parse(row.settings as string),
      shared: Boolean(row.shared),
    };
  }
}

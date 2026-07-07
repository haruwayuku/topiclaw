import { eq } from "drizzle-orm";
import { toolDefinitions } from "./schema";
import type { ToolDefinition, SystemToolConfig, ApiToolConfig } from "@/core/types";

export class ToolRepo {
  constructor(private db: any) {}

  async create(t: ToolDefinition): Promise<void> {
    await this.db.insert(toolDefinitions).values({
      id: t.id, name: t.name, description: t.description, type: t.type,
      systemConfig: t.system ? JSON.stringify(t.system) : null,
      apiConfig: t.api ? JSON.stringify(t.api) : null,
      parameters: JSON.stringify(t.parameters),
      shared: t.shared,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  async getById(id: string): Promise<ToolDefinition | null> {
    const rows = await this.db.select().from(toolDefinitions).where(eq(toolDefinitions.id, id));
    if (rows.length === 0) return null;
    return this.rowToTool(rows[0]);
  }

  async getByName(name: string): Promise<ToolDefinition | null> {
    const rows = await this.db.select().from(toolDefinitions).where(eq(toolDefinitions.name, name));
    if (rows.length === 0) return null;
    return this.rowToTool(rows[0]);
  }

  async list(): Promise<ToolDefinition[]> {
    const rows = await this.db.select().from(toolDefinitions).all();
    return rows.map((r: any) => this.rowToTool(r));
  }

  async update(id: string, partial: Partial<Pick<ToolDefinition, "name" | "description" | "type" | "system" | "api" | "parameters">>): Promise<void> {
    const values: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (partial.name !== undefined) values.name = partial.name;
    if (partial.description !== undefined) values.description = partial.description;
    if (partial.type !== undefined) values.type = partial.type;
    if (partial.system !== undefined) values.systemConfig = JSON.stringify(partial.system);
    if (partial.api !== undefined) values.apiConfig = JSON.stringify(partial.api);
    if (partial.parameters !== undefined) values.parameters = JSON.stringify(partial.parameters);
    await this.db.update(toolDefinitions).set(values).where(eq(toolDefinitions.id, id));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(toolDefinitions).where(eq(toolDefinitions.id, id));
  }

  private rowToTool(row: any): ToolDefinition {
    return {
      id: row.id, name: row.name, description: row.description,
      type: row.type,
      system: row.systemConfig ? JSON.parse(row.systemConfig as string) as SystemToolConfig : undefined,
      api: row.apiConfig ? JSON.parse(row.apiConfig as string) as ApiToolConfig : undefined,
      parameters: JSON.parse(row.parameters as string),
      shared: Boolean(row.shared),
    };
  }
}

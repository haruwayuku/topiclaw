import type { ToolDefinition } from "@/core/types";
import type { ToolRepo } from "@/storage/tool-repo";

export class ToolRegistry {
  private tools: Map<string, ToolDefinition> = new Map();
  private toolRepo: ToolRepo;

  constructor(toolRepo: ToolRepo) {
    this.toolRepo = toolRepo;
  }

  async loadTools(toolIds: string[]): Promise<void> {
    for (const id of toolIds) {
      let tool = await this.toolRepo.getById(id);
      if (!tool) tool = await this.toolRepo.getByName(id);
      if (tool) {
        this.tools.set(tool.name, tool);
      }
    }
  }

  registerBuiltIn(name: string, toolDef: ToolDefinition): void {
    this.tools.set(name, toolDef);
  }

  getTool(name: string): ToolDefinition | null {
    return this.tools.get(name) ?? null;
  }

  getAllTools(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }
}

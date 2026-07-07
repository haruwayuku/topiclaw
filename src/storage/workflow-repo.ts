import { eq } from "drizzle-orm";
import { workflows } from "./schema";
import type { Workflow, DAGNode, Edge, WorkflowTrigger } from "@/core/types";

export class WorkflowRepo {
  constructor(private db: any) {}

  async create(wf: Workflow): Promise<void> {
    await this.db.insert(workflows).values({
      id: wf.id,
      name: wf.name,
      description: wf.description,
      version: wf.version,
      nodes: JSON.stringify(wf.nodes),
      edges: JSON.stringify(wf.edges),
      triggers: JSON.stringify(wf.triggers),
      createdAt: wf.createdAt.toISOString(),
      updatedAt: wf.updatedAt.toISOString(),
    });
  }

  async getById(id: string): Promise<Workflow | null> {
    const rows = await this.db.select().from(workflows).where(eq(workflows.id, id));
    if (rows.length === 0) return null;
    return this.rowToWorkflow(rows[0]);
  }

  async list(): Promise<Workflow[]> {
    const rows = await this.db.select().from(workflows).all();
    return rows.map((r: any) => this.rowToWorkflow(r));
  }

  async update(id: string, partial: Partial<Pick<Workflow, "name" | "description" | "nodes" | "edges" | "triggers">>): Promise<void> {
    const values: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (partial.name !== undefined) values.name = partial.name;
    if (partial.description !== undefined) values.description = partial.description;
    if (partial.nodes !== undefined) values.nodes = JSON.stringify(partial.nodes);
    if (partial.edges !== undefined) values.edges = JSON.stringify(partial.edges);
    if (partial.triggers !== undefined) values.triggers = JSON.stringify(partial.triggers);
    await this.db.update(workflows).set(values).where(eq(workflows.id, id));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(workflows).where(eq(workflows.id, id));
  }

  private rowToWorkflow(row: any): Workflow {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      version: row.version,
      nodes: JSON.parse(row.nodes as string) as DAGNode[],
      edges: JSON.parse(row.edges as string) as Edge[],
      triggers: JSON.parse(row.triggers as string) as WorkflowTrigger[],
      createdAt: new Date(row.createdAt as string),
      updatedAt: new Date(row.updatedAt as string),
    };
  }
}

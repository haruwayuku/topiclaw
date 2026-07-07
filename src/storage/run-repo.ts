import { eq } from "drizzle-orm";
import { workflowRuns, nodeRuns } from "./schema";
import { v4 as uuid } from "uuid";
import type { WorkflowRun, NodeRun } from "@/core/types";

export class RunRepo {
  constructor(private db: any) {}

  async createRun(run: WorkflowRun): Promise<void> {
    await this.db.insert(workflowRuns).values({
      id: run.id, workflowId: run.workflowId, workflowVersion: run.workflowVersion,
      trigger: run.trigger, status: run.status,
      input: JSON.stringify(run.input),
      createdAt: run.createdAt.toISOString(),
      updatedAt: run.updatedAt.toISOString(),
    });
  }

  async getRun(id: string): Promise<WorkflowRun | null> {
    const rows = await this.db.select().from(workflowRuns).where(eq(workflowRuns.id, id));
    if (rows.length === 0) return null;
    return this.rowToRun(rows[0]);
  }

  async listRuns(workflowId?: string): Promise<WorkflowRun[]> {
    let query = this.db.select().from(workflowRuns);
    if (workflowId) query = query.where(eq(workflowRuns.workflowId, workflowId));
    const rows = await query.orderBy(workflowRuns.createdAt).all();
    return rows.map((r: any) => this.rowToRun(r));
  }

  async updateRunStatus(id: string, status: string, output?: Record<string, unknown>): Promise<void> {
    const values: Record<string, unknown> = { status, updatedAt: new Date().toISOString() };
    if (status === "completed" || status === "failed") values.completedAt = new Date().toISOString();
    if (output) values.output = JSON.stringify(output);
    await this.db.update(workflowRuns).set(values).where(eq(workflowRuns.id, id));
  }

  async createNodeRun(runId: string, nr: NodeRun): Promise<string> {
    const id = uuid();
    await this.db.insert(nodeRuns).values({
      id, runId, nodeId: nr.nodeId, status: nr.status,
      input: JSON.stringify(nr.input), attempt: nr.attempt,
    });
    return id;
  }

  async updateNodeRun(id: string, partial: Partial<Pick<NodeRun, "status" | "output" | "error" | "sessionId" | "startedAt" | "completedAt">>): Promise<void> {
    const values: Record<string, unknown> = {};
    if (partial.status !== undefined) values.status = partial.status;
    if (partial.output !== undefined) values.output = JSON.stringify(partial.output);
    if (partial.error !== undefined) values.error = partial.error;
    if (partial.sessionId !== undefined) values.sessionId = partial.sessionId;
    if (partial.startedAt !== undefined) values.startedAt = partial.startedAt.toISOString();
    if (partial.completedAt !== undefined) values.completedAt = partial.completedAt.toISOString();
    await this.db.update(nodeRuns).set(values).where(eq(nodeRuns.id, id));
  }

  async getNodeRun(id: string): Promise<NodeRun | null> {
    const rows = await this.db.select().from(nodeRuns).where(eq(nodeRuns.id, id));
    if (rows.length === 0) return null;
    return this.rowToNodeRun(rows[0]);
  }

  async getNodeRunsByRunId(runId: string): Promise<NodeRun[]> {
    const rows = await this.db.select().from(nodeRuns).where(eq(nodeRuns.runId, runId)).all();
    return rows.map((r: any) => this.rowToNodeRun(r));
  }

  private rowToRun(row: any): WorkflowRun {
    return {
      id: row.id, workflowId: row.workflowId, workflowVersion: row.workflowVersion,
      trigger: row.trigger, status: row.status,
      input: JSON.parse(row.input as string),
      output: row.output ? JSON.parse(row.output as string) : undefined,
      nodeRuns: [],
      createdAt: new Date(row.createdAt as string),
      updatedAt: new Date(row.updatedAt as string),
    };
  }

  private rowToNodeRun(row: any): NodeRun {
    return {
      nodeId: row.nodeId, status: row.status,
      input: JSON.parse(row.input as string),
      output: row.output ? JSON.parse(row.output as string) : {},
      error: row.error || undefined,
      sessionId: row.sessionId || undefined,
      attempt: row.attempt,
      startedAt: row.startedAt ? new Date(row.startedAt as string) : undefined,
      completedAt: row.completedAt ? new Date(row.completedAt as string) : undefined,
    };
  }
}

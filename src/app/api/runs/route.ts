// src/app/api/runs/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { WorkflowRepo } from "@/storage/workflow-repo";
import { RunRepo } from "@/storage/run-repo";
import { getEngineContext } from "@/core/engine-context";
import { v4 as uuid } from "uuid";
import type { WorkflowRun } from "@/core/types";

export const runEventChannels = new Map<string, Set<(event: string, data: string) => void>>();

export function emitRunEvent(runId: string, event: string, data: Record<string, unknown>) {
  const channels = runEventChannels.get(runId);
  if (channels) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const send of channels) send(event, payload);
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const workflowId = url.searchParams.get("workflowId");
  const repo = new RunRepo(getDb());
  const runs = await repo.listRuns(workflowId || undefined);
  return NextResponse.json(runs);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();
  const workflowRepo = new WorkflowRepo(db);
  const runRepo = new RunRepo(db);

  const workflow = await workflowRepo.getById(body.workflowId);
  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  const runId = body.runId || uuid();
  const run: WorkflowRun = {
    id: runId,
    workflowId: workflow.id,
    workflowVersion: workflow.version,
    trigger: body.trigger || "manual",
    status: "pending",
    input: body.input || {},
    nodeRuns: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await runRepo.createRun(run);

  const { engine } = getEngineContext();

  runRepo.updateRunStatus(runId, "running").then(() => {
    emitRunEvent(runId, "run_started", { runId });
  });

  engine.execute(runId, workflow, body.input || {}, (type, data) => {
    emitRunEvent(runId, type, data);
  }).then((output) => {
    emitRunEvent(runId, "run_completed", { runId, output });
  }).catch((err) => {
    emitRunEvent(runId, "run_failed", { runId, error: err.message });
  });

  return NextResponse.json({ runId, status: "pending" }, { status: 202 });
}

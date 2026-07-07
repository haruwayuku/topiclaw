// src/app/api/runs/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { RunRepo } from "@/storage/run-repo";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const repo = new RunRepo(getDb());
  const run = await repo.getRun(id);
  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const nodeRuns = await repo.getNodeRunsByRunId(id);
  return NextResponse.json({ ...run, nodeRuns });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const repo = new RunRepo(getDb());
  const run = await repo.getRun(id);
  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (run.status !== "running" && run.status !== "pending") {
    return NextResponse.json({ error: "Run is not in progress" }, { status: 400 });
  }

  await repo.updateRunStatus(id, "cancelled");
  return NextResponse.json({ ok: true });
}

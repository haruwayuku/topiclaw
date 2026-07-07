// src/app/api/workflows/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { WorkflowRepo } from "@/storage/workflow-repo";
import { validateWorkflow } from "@/core/workflow/validator";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const repo = new WorkflowRepo(db);
  const wf = await repo.getById(id);
  if (!wf) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(wf);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const repo = new WorkflowRepo(db);
  const body = await req.json();
  await repo.update(id, body);
  const wf = await repo.getById(id);
  return NextResponse.json(wf);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const repo = new WorkflowRepo(db);
  await repo.delete(id);
  return NextResponse.json({ ok: true });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // POST /api/workflows/:id → validate
  const db = getDb();
  const repo = new WorkflowRepo(db);
  const wf = await repo.getById(id);
  if (!wf) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const result = validateWorkflow(wf);
  return NextResponse.json(result);
}

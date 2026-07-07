// src/app/api/agent-templates/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { AgentTemplateRepo } from "@/storage/agent-template-repo";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = new AgentTemplateRepo(getDb());
  const t = await repo.getById(id);
  if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(t);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = new AgentTemplateRepo(getDb());
  const body = await req.json();
  await repo.update(id, body);
  return NextResponse.json(await repo.getById(id));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = new AgentTemplateRepo(getDb());
  await repo.delete(id);
  return NextResponse.json({ ok: true });
}

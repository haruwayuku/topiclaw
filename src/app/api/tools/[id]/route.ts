// src/app/api/tools/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { ToolRepo } from "@/storage/tool-repo";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await new ToolRepo(getDb()).getById(id);
  if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(t);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = new ToolRepo(getDb());
  await repo.update(id, await req.json());
  return NextResponse.json(await repo.getById(id));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await new ToolRepo(getDb()).delete(id);
  return NextResponse.json({ ok: true });
}

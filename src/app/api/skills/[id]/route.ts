// src/app/api/skills/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { SkillRepo } from "@/storage/skill-repo";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await new SkillRepo(getDb()).getById(id);
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(s);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const repo = new SkillRepo(getDb());
  await repo.update(id, await req.json());
  return NextResponse.json(await repo.getById(id));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await new SkillRepo(getDb()).delete(id);
  return NextResponse.json({ ok: true });
}

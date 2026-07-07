// src/app/api/skills/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { SkillRepo } from "@/storage/skill-repo";
import { v4 as uuid } from "uuid";
import type { Skill } from "@/core/types";

export async function GET() {
  return NextResponse.json(await new SkillRepo(getDb()).list());
}

export async function POST(req: NextRequest) {
  const repo = new SkillRepo(getDb());
  const body = await req.json();

  const skill: Skill = {
    id: body.id || uuid(),
    name: body.name || "untitled_skill",
    description: body.description || "",
    markdownContent: body.markdownContent || "",
    bindToolIds: body.bindToolIds || [],
    shared: body.shared || false,
  };

  await repo.create(skill);
  return NextResponse.json(skill, { status: 201 });
}

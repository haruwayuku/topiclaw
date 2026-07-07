// src/app/api/tools/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { ToolRepo } from "@/storage/tool-repo";
import { v4 as uuid } from "uuid";
import type { ToolDefinition } from "@/core/types";

export async function GET() {
  return NextResponse.json(await new ToolRepo(getDb()).list());
}

export async function POST(req: NextRequest) {
  const repo = new ToolRepo(getDb());
  const body = await req.json();

  const tool: ToolDefinition = {
    id: body.id || uuid(),
    name: body.name || "untitled_tool",
    description: body.description || "",
    type: body.type || "api",
    system: body.system,
    api: body.api,
    parameters: body.parameters || {},
    shared: body.shared || false,
  };

  await repo.create(tool);
  return NextResponse.json(tool, { status: 201 });
}

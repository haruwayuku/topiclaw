// src/app/api/tools/[id]/test/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { ToolRepo } from "@/storage/tool-repo";
import { executeApiTool } from "@/core/tools/api-tool";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tool = await new ToolRepo(getDb()).getById(id);
  if (!tool) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (tool.type !== "api" || !tool.api) {
    return NextResponse.json({ error: "Only API tools can be tested" }, { status: 400 });
  }
  const body = await req.json();
  const result = await executeApiTool(tool.api, body.params || body);
  return NextResponse.json(result);
}

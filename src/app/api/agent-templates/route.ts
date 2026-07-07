// src/app/api/agent-templates/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { AgentTemplateRepo } from "@/storage/agent-template-repo";
import { v4 as uuid } from "uuid";
import type { AgentTemplate } from "@/core/types";

export async function GET() {
  const repo = new AgentTemplateRepo(getDb());
  return NextResponse.json(await repo.list());
}

export async function POST(req: NextRequest) {
  const repo = new AgentTemplateRepo(getDb());
  const body = await req.json();

  const template: AgentTemplate = {
    id: body.id || uuid(),
    name: body.name || "Untitled",
    description: body.description || "",
    systemPrompt: body.systemPrompt || "You are a helpful assistant.",
    provider: body.provider || "anthropic",
    modelId: body.modelId || "claude-sonnet-4-5",
    thinkingLevel: body.thinkingLevel || "off",
    defaultTools: body.defaultTools || ["read", "bash"],
    settings: body.settings || { compactionEnabled: true, retryEnabled: true, maxRetries: 2, idleTTL: 600 },
    shared: body.shared || false,
  };

  await repo.create(template);
  return NextResponse.json(template, { status: 201 });
}

// src/app/api/workflows/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/storage/db";
import { WorkflowRepo } from "@/storage/workflow-repo";
import { v4 as uuid } from "uuid";
import type { Workflow, DAGNode, Edge } from "@/core/types";

export async function GET() {
  const db = getDb();
  const repo = new WorkflowRepo(db);
  const workflows = await repo.list();
  return NextResponse.json(workflows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const repo = new WorkflowRepo(db);
  const body = await req.json();

  const workflow: Workflow = {
    id: body.id || uuid(),
    name: body.name || "Untitled",
    description: body.description || "",
    version: body.version || 1,
    nodes: (body.nodes || []) as DAGNode[],
    edges: (body.edges || []) as Edge[],
    triggers: body.triggers || ["manual"],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await repo.create(workflow);
  return NextResponse.json(workflow, { status: 201 });
}

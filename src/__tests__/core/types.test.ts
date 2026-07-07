import { describe, it, expect } from "vitest";
import type { DAGNode, Edge, Workflow, WorkflowRun } from "@/core/types";

describe("Core Types", () => {
  it("DAGNode has required fields", () => {
    const node: DAGNode = {
      id: "n1",
      label: "Test Agent",
      type: "agent",
      agentTemplateId: "t1",
      inputMapping: { "user.text": "$.input.message" },
      outputMapping: { summary: "$.result" },
      timeout: 300,
      retryCount: 2,
      failureStrategy: "stop",
    };
    expect(node.type).toBe("agent");
  });

  it("Edge connects source and target nodes", () => {
    const edge: Edge = {
      id: "e1",
      sourceNodeId: "n1",
      targetNodeId: "n2",
      priority: 0,
    };
    expect(edge.sourceNodeId).toBe("n1");
    expect(edge.targetNodeId).toBe("n2");
  });

  it("Workflow has nodes and edges", () => {
    const wf: Workflow = {
      id: "wf1",
      name: "Test Workflow",
      description: "A test",
      version: 1,
      nodes: [
        { id: "n1", label: "Start", type: "agent", agentTemplateId: "t1", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" },
        { id: "n2", label: "End", type: "agent", agentTemplateId: "t1", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" },
      ],
      edges: [
        { id: "e1", sourceNodeId: "n1", targetNodeId: "n2", priority: 0 },
      ],
      triggers: ["manual"],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    expect(wf.nodes).toHaveLength(2);
    expect(wf.edges).toHaveLength(1);
  });

  it("WorkflowRun tracks execution status", () => {
    const run: WorkflowRun = {
      id: "r1",
      workflowId: "wf1",
      workflowVersion: 1,
      trigger: "manual",
      status: "pending",
      input: { message: "hello" },
      nodeRuns: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    expect(run.status).toBe("pending");
  });
});

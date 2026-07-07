import { describe, it, expect } from "vitest";
import { validateWorkflow } from "@/core/workflow/validator";
import type { Workflow, DAGNode, Edge } from "@/core/types";

function makeWf(nodes: DAGNode[], edges: Edge[]): Workflow {
  return { id: "wf1", name: "test", description: "", version: 1, nodes, edges, triggers: ["manual"], createdAt: new Date(), updatedAt: new Date() };
}

function agent(id: string): DAGNode {
  return { id, label: id, type: "agent", agentTemplateId: "t1", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" };
}

function router(id: string): DAGNode {
  return { id, label: id, type: "router", inputMapping: {}, outputMapping: {}, timeout: 0, retryCount: 0, failureStrategy: "stop" };
}

function split(id: string): DAGNode {
  return { id, label: id, type: "parallel-split", inputMapping: {}, outputMapping: {}, timeout: 0, retryCount: 0, failureStrategy: "stop" };
}

function join(id: string): DAGNode {
  return { id, label: id, type: "parallel-join", inputMapping: {}, outputMapping: {}, timeout: 0, retryCount: 0, failureStrategy: "stop" };
}

describe("Workflow Validator", () => {
  it("validates a simple linear workflow", () => {
    const result = validateWorkflow(makeWf(
      [agent("n1"), agent("n2")],
      [{ id: "e1", sourceNodeId: "n1", targetNodeId: "n2", priority: 0 }]
    ));
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects empty nodes", () => {
    const result = validateWorkflow(makeWf([], []));
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("at least one node");
  });

  it("rejects edges referencing non-existent nodes", () => {
    const result = validateWorkflow(makeWf(
      [agent("n1")],
      [{ id: "e1", sourceNodeId: "n1", targetNodeId: "n2", priority: 0 }]
    ));
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("n2");
  });

  it("detects cycles", () => {
    const result = validateWorkflow(makeWf(
      [agent("n1"), agent("n2")],
      [
        { id: "e1", sourceNodeId: "n1", targetNodeId: "n2", priority: 0 },
        { id: "e2", sourceNodeId: "n2", targetNodeId: "n1", priority: 0 },
      ]
    ));
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("cycle");
  });

  it("rejects agent node without template", () => {
    const result = validateWorkflow(makeWf(
      [{ id: "n1", label: "a", type: "agent", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" }],
      []
    ));
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("agentTemplateId");
  });

  it("validates parallel-split has matching join", () => {
    const result = validateWorkflow(makeWf(
      [split("s1"), agent("n1"), agent("n2"), join("j1")],
      [
        { id: "e1", sourceNodeId: "s1", targetNodeId: "n1", priority: 0 },
        { id: "e2", sourceNodeId: "s1", targetNodeId: "n2", priority: 0 },
        { id: "e3", sourceNodeId: "n1", targetNodeId: "j1", priority: 0 },
        { id: "e4", sourceNodeId: "n2", targetNodeId: "j1", priority: 0 },
      ]
    ));
    expect(result.valid).toBe(true);
  });

  it("rejects parallel-split without matching join", () => {
    const result = validateWorkflow(makeWf(
      [split("s1"), agent("n1")],
      [{ id: "e1", sourceNodeId: "s1", targetNodeId: "n1", priority: 0 }]
    ));
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("parallel-split");
  });
});

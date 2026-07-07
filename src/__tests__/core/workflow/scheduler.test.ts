import { describe, it, expect } from "vitest";
import { topologicalSort, getEntryNodes, getDependencies } from "@/core/workflow/scheduler";
import type { Workflow, DAGNode, Edge } from "@/core/types";

function agent(id: string): DAGNode {
  return { id, label: id, type: "agent", agentTemplateId: "t1", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" };
}

function makeWf(nodes: DAGNode[], edges: Edge[]): Workflow {
  return { id: "wf1", name: "test", description: "", version: 1, nodes, edges, triggers: ["manual"], createdAt: new Date(), updatedAt: new Date() };
}

describe("Workflow Scheduler", () => {
  it("topological sort for linear workflow", () => {
    const levels = topologicalSort(makeWf(
      [agent("A"), agent("B"), agent("C")],
      [
        { id: "e1", sourceNodeId: "A", targetNodeId: "B", priority: 0 },
        { id: "e2", sourceNodeId: "B", targetNodeId: "C", priority: 0 },
      ]
    ));
    expect(levels).toEqual([["A"], ["B"], ["C"]]);
  });

  it("parallel nodes appear in the same level", () => {
    const levels = topologicalSort(makeWf(
      [agent("A"), agent("B"), agent("C")],
      [
        { id: "e1", sourceNodeId: "A", targetNodeId: "B", priority: 0 },
        { id: "e2", sourceNodeId: "A", targetNodeId: "C", priority: 0 },
      ]
    ));
    expect(levels[0]).toEqual(["A"]);
    expect(new Set(levels[1])).toEqual(new Set(["B", "C"]));
  });

  it("diamond pattern", () => {
    const levels = topologicalSort(makeWf(
      [agent("A"), agent("B"), agent("C"), agent("D")],
      [
        { id: "e1", sourceNodeId: "A", targetNodeId: "B", priority: 0 },
        { id: "e2", sourceNodeId: "A", targetNodeId: "C", priority: 0 },
        { id: "e3", sourceNodeId: "B", targetNodeId: "D", priority: 0 },
        { id: "e4", sourceNodeId: "C", targetNodeId: "D", priority: 0 },
      ]
    ));
    expect(levels[0]).toEqual(["A"]);
    expect(new Set(levels[1])).toEqual(new Set(["B", "C"]));
    expect(levels[2]).toEqual(["D"]);
  });

  it("entry nodes have no incoming edges", () => {
    const wf = makeWf(
      [agent("A"), agent("B"), agent("C")],
      [
        { id: "e1", sourceNodeId: "A", targetNodeId: "C", priority: 0 },
        { id: "e2", sourceNodeId: "B", targetNodeId: "C", priority: 0 },
      ]
    );
    const entries = getEntryNodes(wf);
    expect(new Set(entries)).toEqual(new Set(["A", "B"]));
  });

  it("getDependencies returns upstream node IDs", () => {
    const wf = makeWf(
      [agent("A"), agent("B"), agent("C")],
      [
        { id: "e1", sourceNodeId: "A", targetNodeId: "C", priority: 0 },
        { id: "e2", sourceNodeId: "B", targetNodeId: "C", priority: 0 },
      ]
    );
    const deps = getDependencies("C", wf);
    expect(new Set(deps)).toEqual(new Set(["A", "B"]));
  });
});

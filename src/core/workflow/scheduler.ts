import type { Workflow } from "@/core/types";

export function getEntryNodes(wf: Workflow): string[] {
  const hasIncoming = new Set(wf.edges.map(e => e.targetNodeId));
  return wf.nodes.filter(n => !hasIncoming.has(n.id)).map(n => n.id);
}

export function getDependencies(nodeId: string, wf: Workflow): string[] {
  return wf.edges.filter(e => e.targetNodeId === nodeId).map(e => e.sourceNodeId);
}

export function getDownstreamNodes(nodeId: string, wf: Workflow): string[] {
  return wf.edges.filter(e => e.sourceNodeId === nodeId).map(e => e.targetNodeId);
}

export function topologicalSort(wf: Workflow): string[][] {
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const node of wf.nodes) {
    inDegree.set(node.id, 0);
    adj.set(node.id, []);
  }

  for (const edge of wf.edges) {
    adj.get(edge.sourceNodeId)?.push(edge.targetNodeId);
    inDegree.set(edge.targetNodeId, (inDegree.get(edge.targetNodeId) || 0) + 1);
  }

  const levels: string[][] = [];
  let currentLevel = getEntryNodes(wf);

  while (currentLevel.length > 0) {
    levels.push([...currentLevel]);
    const nextLevel: string[] = [];

    for (const nodeId of currentLevel) {
      for (const next of adj.get(nodeId) || []) {
        const newDegree = (inDegree.get(next) || 1) - 1;
        inDegree.set(next, newDegree);
        if (newDegree === 0) {
          nextLevel.push(next);
        }
      }
    }

    currentLevel = nextLevel;
  }

  return levels;
}

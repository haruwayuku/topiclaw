import type { Workflow } from "@/core/types";

export function validateWorkflow(wf: Workflow): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // 1. At least one node
  if (wf.nodes.length === 0) {
    errors.push("Workflow must have at least one node.");
    return { valid: false, errors };
  }

  const nodeIds = new Set(wf.nodes.map(n => n.id));

  // 2. Edge references
  for (const edge of wf.edges) {
    if (!nodeIds.has(edge.sourceNodeId)) {
      errors.push(`Edge "${edge.id}" references non-existent source node "${edge.sourceNodeId}".`);
    }
    if (!nodeIds.has(edge.targetNodeId)) {
      errors.push(`Edge "${edge.id}" references non-existent target node "${edge.targetNodeId}".`);
    }
  }

  // 3. Agent nodes must have agentTemplateId
  for (const node of wf.nodes) {
    if (node.type === "agent" && !node.agentTemplateId) {
      errors.push(`Agent node "${node.id}" is missing agentTemplateId.`);
    }
  }

  // 4. Cycle detection (DFS)
  const adj = new Map<string, string[]>();
  for (const n of wf.nodes) adj.set(n.id, []);
  for (const e of wf.edges) adj.get(e.sourceNodeId)?.push(e.targetNodeId);

  const visited = new Set<string>();
  const onStack = new Set<string>();

  function hasCycle(nodeId: string): boolean {
    visited.add(nodeId);
    onStack.add(nodeId);
    for (const next of adj.get(nodeId) || []) {
      if (!visited.has(next)) {
        if (hasCycle(next)) return true;
      } else if (onStack.has(next)) {
        return true;
      }
    }
    onStack.delete(nodeId);
    return false;
  }

  for (const nodeId of nodeIds) {
    if (!visited.has(nodeId) && hasCycle(nodeId)) {
      errors.push("Workflow contains a cycle.");
      break;
    }
  }

  // 5. parallel-split must have corresponding parallel-join downstream
  const splitNodes = wf.nodes.filter(n => n.type === "parallel-split");
  const joinNodes = wf.nodes.filter(n => n.type === "parallel-join");

  if (splitNodes.length > 0 && joinNodes.length === 0) {
    errors.push("Workflow has parallel-split node(s) but no parallel-join node.");
  }
  if (joinNodes.length > splitNodes.length) {
    errors.push("Workflow has more parallel-join nodes than parallel-split nodes.");
  }

  return { valid: errors.length === 0, errors };
}

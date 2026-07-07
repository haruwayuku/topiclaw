"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ReactFlow, Controls, Background, MiniMap, useNodesState, useEdgesState,
  addEdge, Connection, BackgroundVariant, Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AgentNode } from "./nodes/agent-node";
import { RouterNode } from "./nodes/router-node";
import { NodeConfigPanel } from "./node-config";
import { Button } from "@/components/ui/button";
import { Save, Plus } from "lucide-react";
import { useWorkflowStore } from "@/stores/workflow-store";

import type { Node as RFNode, Edge as RFEdge } from "@xyflow/react";

const nodeTypes = { agentNode: AgentNode, routerNode: RouterNode };

let nodeIdCounter = 0;

export function WorkflowDesigner({ workflowId }: { workflowId: string }) {
  const { workflows, updateWorkflow } = useWorkflowStore();
  const workflow = workflows.find(w => w.id === workflowId);
  const [nodes, setNodes, onNodesChange] = useNodesState<RFNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<RFEdge>([]);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!workflow) return;
    const loadedNodes = workflow.nodes.map((n: any) => ({
      id: n.id,
      type: n.type === "agent" ? "agentNode" : n.type === "router" ? "routerNode" : "agentNode",
      position: n.position || { x: 100 + Math.random() * 300, y: 100 + Math.random() * 200 },
      data: { label: n.label, ...n },
    }));
    const loadedEdges = workflow.edges.map((e: any) => ({
      id: e.id, source: e.sourceNodeId, target: e.targetNodeId, animated: true,
    }));
    setNodes(loadedNodes as any);
    setEdges(loadedEdges as any);
    nodeIdCounter = loadedNodes.length;
  }, [workflow?.id]);

  const onConnect = useCallback((params: Connection) => setEdges(eds => addEdge({ ...params, animated: true }, eds)), []);

  const onNodeClick = useCallback((_event: any, node: Node) => setSelectedNode(node), []);

  const handleNodeDataChange = (newData: any) => {
    setNodes(nds => nds.map(n => n.id === selectedNode?.id ? { ...n, data: newData } : n));
    setSelectedNode((prev: any) => prev ? { ...prev, data: newData } : null);
  };

  const addNode = (type: string) => {
    const id = `node_${++nodeIdCounter}`;
    setNodes(nds => [...nds, {
      id, type, position: { x: 200 + Math.random() * 200, y: 150 + Math.random() * 200 },
      data: { label: type === "agentNode" ? "Agent" : "Router", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" },
    }]);
  };

  const handleSave = async () => {
    setSaving(true);
    const workflowNodes = nodes.map(n => ({
      id: n.id, label: n.data.label, type: n.type === "agentNode" ? "agent" : "router",
      agentTemplateId: n.data.agentTemplateId, inputMapping: n.data.inputMapping || {}, outputMapping: n.data.outputMapping || {},
      timeout: n.data.timeout || 300, retryCount: n.data.retryCount || 0, failureStrategy: n.data.failureStrategy || "stop",
    }));
    const workflowEdges = edges.map(e => ({ id: e.id, sourceNodeId: e.source, targetNodeId: e.target, priority: 0 }));
    await updateWorkflow(workflowId, { nodes: workflowNodes, edges: workflowEdges });
    setSaving(false);
  };

  if (!workflow) return <div className="p-6">Loading...</div>;

  return (
    <div className="flex h-full">
      <div className="flex-1 relative">
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => addNode("agentNode")}><Plus className="mr-1 h-3 w-3" />Agent</Button>
          <Button size="sm" variant="outline" onClick={() => addNode("routerNode")}><Plus className="mr-1 h-3 w-3" />Router</Button>
          <Button size="sm" onClick={handleSave} disabled={saving}><Save className="mr-1 h-3 w-3" />{saving ? "Saving..." : "Save"}</Button>
        </div>
        <ReactFlow
          nodes={nodes} edges={edges}
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
          onConnect={onConnect} onNodeClick={onNodeClick}
          nodeTypes={nodeTypes} fitView
        >
          <Controls />
          <MiniMap />
          <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
        </ReactFlow>
      </div>
      <NodeConfigPanel node={selectedNode} onChange={handleNodeDataChange} />
    </div>
  );
}

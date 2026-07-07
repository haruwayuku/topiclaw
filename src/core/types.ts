// src/core/types.ts

export type NodeType = "agent" | "router" | "condition" | "parallel-split" | "parallel-join";
export type RunStatus = "pending" | "running" | "completed" | "failed" | "cancelled";
export type NodeStatus = "pending" | "running" | "completed" | "failed" | "skipped";
export type FailureStrategy = "stop" | "skip" | "fallback";
export type WorkflowTrigger = "manual" | "cron" | "webhook";

export interface DAGNode {
  id: string;
  label: string;
  type: NodeType;
  agentTemplateId?: string;
  skillIds?: string[];
  toolIds?: string[];
  inputMapping: Record<string, string>;   // fieldName → JSON Path expression
  outputMapping: Record<string, string>;   // fieldName → JSON Path expression
  timeout: number;
  retryCount: number;
  failureStrategy: FailureStrategy;
  fallbackNodeId?: string;
}

export interface Edge {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  condition?: string;        // JavaScript expression for router/condition nodes
  priority: number;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  version: number;
  nodes: DAGNode[];
  edges: Edge[];
  triggers: WorkflowTrigger[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  provider: string;
  modelId: string;
  thinkingLevel: "off" | "minimal" | "low" | "medium" | "high" | "xhigh";
  defaultTools: string[];
  settings: {
    compactionEnabled: boolean;
    retryEnabled: boolean;
    maxRetries: number;
    idleTTL: number; // seconds
  };
  shared: boolean;
}

export interface SystemToolConfig {
  action: "bash" | "read" | "write" | "edit" | "fetch" | "grep" | "find" | "ls";
  env?: Record<string, string>;
}

export interface ApiToolConfig {
  method: "GET" | "POST" | "PUT" | "DELETE";
  url: string;
  headers?: Record<string, string>;
  bodyTemplate?: string;
  credentialId?: string;
  timeout: number;
  retryOnStatus?: number[];
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  type: "system" | "api";
  system?: SystemToolConfig;
  api?: ApiToolConfig;
  parameters: Record<string, unknown>; // JSON Schema
  shared: boolean;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  markdownContent: string;
  bindToolIds: string[];
  shared: boolean;
}

export interface NodeRun {
  nodeId: string;
  status: NodeStatus;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  error?: string;
  sessionId?: string;
  attempt: number;
  startedAt?: Date;
  completedAt?: Date;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  workflowVersion: number;
  trigger: WorkflowTrigger;
  status: RunStatus;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
  nodeRuns: NodeRun[];
  createdAt: Date;
  updatedAt: Date;
}

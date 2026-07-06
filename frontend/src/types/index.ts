// === Message types (WebSocket protocol) ===

export interface WSMessageBase {
  type: string;
  timestamp: string;
}

export interface PlanMessage extends WSMessageBase {
  type: 'plan';
  steps: DiagnosisStep[];
}

export interface AgentActionMessage extends WSMessageBase {
  type: 'agent_action';
  agent: 'bag_scanner' | 'topology_agent' | 'code_artifact';
  action: string;
  params: Record<string, unknown>;
}

export interface AgentResultMessage extends WSMessageBase {
  type: 'agent_result';
  agent: string;
  result: Record<string, unknown>;
}

export interface EvidenceMessage extends WSMessageBase {
  type: 'evidence';
  item: EvidenceItem;
}

export interface RootCauseMessage extends WSMessageBase {
  type: 'root_cause';
  finding: RootCause;
}

export interface ReportMessage extends WSMessageBase {
  type: 'report';
  report: DiagnosisReport;
}

export interface ErrorMessage extends WSMessageBase {
  type: 'error';
  message: string;
}

export type WSMessage =
  | PlanMessage
  | AgentActionMessage
  | AgentResultMessage
  | EvidenceMessage
  | RootCauseMessage
  | ReportMessage
  | ErrorMessage;

// === Diagnosis types ===

export interface DiagnosisStep {
  id: string;
  agent: string;
  action: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  depends_on: string[];
}

export interface EvidenceItem {
  step: number;
  agent: string;
  finding: string;
  confidence: number;
  timestamp?: string;
}

export interface RootCause {
  module: string;
  topic: string;
  cause_type: string;
  confidence: number;
  detail: string;
  code_file?: string;
  code_snippet?: string;
  recommendation?: string;
}

export interface DiagnosisReport {
  session_id: string;
  symptom: string;
  root_cause: RootCause;
  evidence_chain: EvidenceItem[];
  recommendation: string;
}

// === Knowledge Graph types ===

export interface ModuleNode {
  name: string;
  version: string;
  repo_url: string;
  code_path: string;
}

export interface TopicNode {
  name: string;
  msg_type: string;
  schema_hash: string;
  qos_profile: Record<string, string>;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: 'PUBLISHES' | 'SUBSCRIBES_BY' | 'DEPENDS_ON';
  properties: Record<string, unknown>;
}

export interface TopologyGraph {
  nodes: Array<
    | { data: { id: string; label: string; type: 'module'; properties: ModuleNode } }
    | { data: { id: string; label: string; type: 'topic'; properties: TopicNode } }
  >;
  edges: Array<{
    data: {
      id: string;
      source: string;
      target: string;
      label: string;
      properties: Record<string, unknown>;
    };
  }>;
}

// === Chat types ===

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  timestamp: string;
  thinking?: string;
  artifacts?: Array<{ type: string; data: unknown }>;
}

// === Session types ===

export interface SessionInfo {
  id: string;
  status: 'created' | 'bag_uploaded' | 'diagnosing' | 'completed' | 'failed';
  created_at: string;
  bag_id?: string;
  bag_name?: string;
}

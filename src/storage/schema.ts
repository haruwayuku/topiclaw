import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// ── Workflow definitions ──

export const workflows = sqliteTable("workflows", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  version: integer("version").notNull().default(1),
  nodes: text("nodes").notNull().default("[]"),     // JSON: DAGNode[]
  edges: text("edges").notNull().default("[]"),     // JSON: Edge[]
  triggers: text("triggers").notNull().default('["manual"]'), // JSON: WorkflowTrigger[]
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Agent templates ──

export const agentTemplates = sqliteTable("agent_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  systemPrompt: text("system_prompt").notNull().default(""),
  provider: text("provider").notNull(),
  modelId: text("model_id").notNull(),
  thinkingLevel: text("thinking_level").notNull().default("off"),
  defaultTools: text("default_tools").notNull().default("[]"),  // JSON: string[]
  settings: text("settings").notNull().default("{}"),           // JSON
  shared: integer("shared", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Tool definitions ──

export const toolDefinitions = sqliteTable("tool_definitions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  type: text("type").notNull(),                    // "system" | "api"
  systemConfig: text("system_config"),             // JSON: SystemToolConfig | null
  apiConfig: text("api_config"),                   // JSON: ApiToolConfig | null
  parameters: text("parameters").notNull().default("{}"),  // JSON Schema
  shared: integer("shared", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Skills ──

export const skills = sqliteTable("skills", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  markdownContent: text("markdown_content").notNull().default(""),
  bindToolIds: text("bind_tool_ids").notNull().default("[]"), // JSON: string[]
  shared: integer("shared", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Workflow runs ──

export const workflowRuns = sqliteTable("workflow_runs", {
  id: text("id").primaryKey(),
  workflowId: text("workflow_id").notNull(),
  workflowVersion: integer("workflow_version").notNull(),
  trigger: text("trigger").notNull(),
  status: text("status").notNull().default("pending"),
  input: text("input").notNull().default("{}"),     // JSON
  output: text("output"),                           // JSON | null
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  completedAt: text("completed_at"),
});

// ── Node runs ──

export const nodeRuns = sqliteTable("node_runs", {
  id: text("id").primaryKey(),
  runId: text("run_id").notNull().references(() => workflowRuns.id, { onDelete: "cascade" }),
  nodeId: text("node_id").notNull(),
  status: text("status").notNull().default("pending"),
  input: text("input").notNull().default("{}"),     // JSON
  output: text("output"),                           // JSON | null
  error: text("error"),
  sessionId: text("session_id"),
  attempt: integer("attempt").notNull().default(1),
  startedAt: text("started_at"),
  completedAt: text("completed_at"),
});

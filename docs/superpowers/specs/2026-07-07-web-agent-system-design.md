# Web Agent System Design

**Date:** 2026-07-07
**Status:** Draft

## Overview

A web-based Agent system for enterprise workflow automation, with secondary support for coding assistance and general chat. Administrators configure DAG-based workflows composing Agents, Skills, and Tools through a visual designer; end users trigger workflows through a conversational interface.

## Core Requirements

| Dimension | Decision |
|-----------|----------|
| Primary use case | Enterprise workflow automation (with coding assistance & general chat support) |
| Users | Administrators (workflow design + config) and end users (conversational trigger), tiered UI |
| Orchestration model | Hybrid DAG: routing dispatch + pipeline chaining |
| Tech stack | Full-stack TypeScript (Next.js + Node.js) |
| Runtime | Server-side execution |
| Tools | System-level (bash/file/network) + API/service tools |
| Skills | Instruction-driven tool packages (Markdown directive + associated tools, analogous to pi Skills) |
| Multi-tenancy | Single-tenant initially, architecture reserves extension points |

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Web UI                               │
│   ┌──────────────────┐    ┌──────────────────────────────┐   │
│   │   Admin Panel     │    │   User Chat Interface       │   │
│   │  - DAG Designer   │    │  - Conversational trigger   │   │
│   │  - Config Manager │    │  - Workflow progress view   │   │
│   │  - Template Mgmt  │    │  - History                  │   │
│   └────────┬───────────┘    └──────────────┬───────────────┘   │
└────────────┼────────────────────────────────┼──────────────────┘
             │                                │
    ┌────────▼──────────┐          ┌──────────▼──────────┐
    │   Config API      │          │   Runtime API       │
    │  (CRUD)           │          │  (trigger/query/SSE) │
    └────────┬──────────┘          └──────────┬──────────┘
             │                                │
    ┌────────▼────────────────────────────────▼──────────┐
    │                   Core Layer                        │
    │  ┌──────────────────┐  ┌─────────────────────────┐  │
    │  │  Workflow Engine  │  │   Agent Manager         │  │
    │  │  - DAG parse/val  │  │   - Session pool        │  │
    │  │  - Node scheduler │  │   - Skill injection     │  │
    │  │  - Parallel exec  │  │   - Tool registration   │  │
    │  │  - State passing  │  │   - Session persistence │  │
    │  └────────┬─────────┘  └────────────┬────────────┘  │
    │           │                          │               │
    │  ┌────────▼──────────────────────────▼──────────┐    │
    │  │              Tool Registry                    │    │
    │  │   System Tools (bash/file/network)            │    │
    │  │   API Tools (REST/GraphQL/DB)                 │    │
    │  └──────────────────────────────────────────────┘    │
    └──────────────────────┬──────────────────────────────┘
                           │
    ┌──────────────────────▼──────────────────────────────┐
    │                 Storage Layer                        │
    │  Config DB | Session DB | Run Log DB                 │
    └─────────────────────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Responsibility |
|-------|---------------|
| **Web UI** | Admin: DAG designer, config management, template/skill/tool CRUD. User: conversational trigger, progress monitoring, history |
| **Config API** | CRUD for workflows, agent templates, skills, and tools |
| **Runtime API** | Workflow trigger, execution status query, streaming output push (SSE) |
| **Workflow Engine** | DAG parsing & validation, topological sort, node scheduling, parallel/conditional branching, state passing between nodes |
| **Agent Manager** | AgentSession lifecycle, session pooling, skill injection, tool binding, session compaction |
| **Tool Registry** | Unified management of system tools and API tools, injected on-demand into agents |
| **Storage Layer** | Configuration persistence, execution records, session logs |

## Data Model

### Workflow (workflow template)

```
Workflow
├── id, name, description
├── version                     (supports versioning)
├── nodes: DAGNode[]
│   ├── id, label
│   ├── type: "agent" | "router" | "condition" | "parallel-split" | "parallel-join"
│   ├── agentTemplateId         (required when type=agent)
│   ├── skillIds[]              (bound skills)
│   ├── toolIds[]               (extra tools, merged with agent template defaults)
│   ├── inputMapping            (JSON Path expressions extracting fields from upstream/user input)
│   ├── outputMapping           (output field mapping for downstream nodes)
│   ├── timeout                 (default 300s)
│   └── retryCount              (default 0)
├── edges: Edge[]
│   ├── sourceNodeId → targetNodeId
│   ├── condition               (routing expression for condition-type nodes)
│   └── priority                (for multi-outlet edges)
└── triggers[]                  (manual | cron | webhook)
```

### AgentTemplate

```
AgentTemplate
├── id, name, description
├── systemPrompt
├── model                       (provider + modelId)
├── thinkingLevel               (off | minimal | low | medium | high | xhigh)
├── defaultTools[]              (default enabled tools)
├── settings                    (compaction, retry, etc.)
└── shared                     (cross-workflow reusable)
```

### ToolDefinition

```
ToolDefinition
├── id, name, description
├── type: "system" | "api"
├── system: { action: "bash"|"read"|"write"|"edit"|"fetch"|"grep"|"find"|"ls", ... }
├── api: { method, url, headers, bodyTemplate, credentialId, timeout, retryOnStatus[] }
├── parameters                  (JSON Schema)
└── shared
```

### Skill

```
Skill
├── id, name, description
├── markdownContent             (directive content)
├── bindToolIds[]               (associated tool IDs)
└── shared
```

### WorkflowRun (execution instance)

```
WorkflowRun
├── id, workflowId, version
├── trigger: "manual" | "cron" | "webhook"
├── status: "pending" | "running" | "completed" | "failed" | "cancelled"
├── nodeRuns: NodeRun[]
│   ├── nodeId, status
│   ├── input / output          (JSON)
│   ├── sessionId               (associated AgentSession record)
│   └── startedAt / completedAt
└── createdAt, updatedAt
```

### Key Design Decisions

- **AgentTemplate decoupled from Workflow**: same template reusable across workflows
- **Tool system bifurcated**: system tools wrap pi built-in capabilities; API tools issue HTTP requests; both use unified JSON Schema parameters
- **inputMapping / outputMapping**: JSON Path expressions defining field extraction and transformation between nodes
- **Flexible tool binding**: Agent template has default tools; workflow nodes can add or override
- **Node failure strategy**: `stop` (terminate workflow) | `skip` (continue) | `fallback` (alternate branch)

## Workflow Engine

### Execution Flow

```
User trigger
      │
      ▼
DAG topological sort    → detect cycles, determine execution order
      │
      ▼
Build execution queue   → initial nodes enqueued
      │
      ▼
Scheduler loop ─────────────┐
      │                      │
      ├─ Check ready nodes   │  (all upstream completed)
      ├─ Dispatch by type:   │
      │   agent    → execute AgentSession
      │   router   → short-circuit condition match
      │   condition → multi-path dispatch
      │   parallel  → fork / join
      │                      │
      ├─ Write result to NodeRun
      ├─ Enqueue next batch
      └──────────────────────┘
      │
      ▼
All nodes completed → aggregate final output
```

### Node Behaviors

| Type | Behavior |
|------|----------|
| **agent** | Assemble context via `inputMapping` → create/reuse AgentSession → inject Skills + Tools → send prompt → await completion → extract result via `outputMapping` |
| **router** | Read upstream output → match against `edges.condition` expressions → activate first matching outlet (short-circuit) |
| **condition** | Like router but multi-dispatch — all matching condition edges activate simultaneously |
| **parallel-split** | All outlet edges activate simultaneously; downstream nodes run in parallel |
| **parallel-join** | Wait for all direct upstream nodes → merge multiple inputs into a list → pass to downstream |

### Parallel Execution

- Each parallel node's downstream agents get independent `AgentSession` instances — no shared state
- Resource pool limit: `maxConcurrentAgents` (default 5), excess queued

## Agent Manager

### Session Lifecycle

```
create → active → completed → retained (reusable)
             │
             ├── idle timeout (TTL) → destroyed
             │
             └── compaction (context overflow) → compacted then continue
```

| Operation | Description |
|-----------|-------------|
| **Create** | Factory creates pi `AgentSession` from AgentTemplate: injects system prompt, model, tools, skills |
| **Reuse** | Pool provides idle sessions during tool execution; existing agent state can be reused |
| **Compaction** | Auto-triggered when context approaches limit; calls pi's `compact()` |
| **Idle destroy** | Idle longer than `idleTTL` (default 600s, configurable per template) → `dispose()` |
| **Persistence** | After each agent node completes, session record written to Session DB |

### Pool Strategy

- Grouped by `(agentTemplateId, workflowRunId)`; prefer reuse within same group
- Max concurrency: `pool.maxSize`; excess queued
- Priority: current workflow nodes > new workflow triggers

### Workspace Isolation

Each workflow run instance gets an isolated temp directory:

```
/tmp/workflow-runs/<runId>/
    ├── workspace/       ← Agent operates here
    └── logs/            ← execution logs
```

All system tool cwds are scoped to this directory.

## Tool Registry & Skills

### System Tools

Directly wrap pi's built-in tools (`read`, `write`, `edit`, `bash`, `grep`, `find`, `ls`) plus a `fetch` tool for network requests. All file operations are path-scoped to the workflow run's isolated workspace directory.

### API Tools

```typescript
interface ApiToolDefinition {
  method: "GET" | "POST" | "PUT" | "DELETE";
  url: string;              // supports {{param}} template variables
  headers: Record<string, string>;
  bodyTemplate?: string;    // supports template variables
  credentialId?: string;    // references credential from secrets manager
  timeout: number;          // default 30s
  retryOnStatus?: number[]; // e.g. [429, 502, 503]
}
```

Template variables are resolved from node input at runtime.

### Skill Injection

```
Skill Definition (Markdown + associated Tool IDs)
        │
        ▼
AgentSession creation
        │
   ┌────▼────┐
   │ Append   │  → Append skill markdown to system prompt:
   │ to prompt│    "When the user asks about X, use skill Y..."
   └────┬────┘
        │
   ┌────▼────┐
   │ Inject   │  → Register skill-associated tools into AgentSession
   │ tools    │
   └─────────┘
```

Aligned with pi Skills mechanism — Skills are Markdown directives telling the agent when and how to use specific tools.

## API Design

### Config API (Admin)

```
POST   /api/workflows                    Create/update workflow
GET    /api/workflows                    List workflows
GET    /api/workflows/:id                Detail (including DAG structure)
DELETE /api/workflows/:id                Delete
POST   /api/workflows/:id/validate       Validate DAG (cycle detection, reference integrity)

POST   /api/agent-templates              CRUD agent templates
GET    /api/agent-templates
GET    /api/agent-templates/:id
DELETE /api/agent-templates/:id

POST   /api/tools                        CRUD tool definitions
GET    /api/tools
GET    /api/tools/:id/test               Test tool invocation

POST   /api/skills                       CRUD skills
GET    /api/skills
```

### Runtime API (Trigger & Query)

```
POST   /api/runs                         Trigger workflow execution
  body: { workflowId, input: {...}, trigger: "manual" }
  response: { runId, status: "pending" }

GET    /api/runs/:runId                  Query run status
  response: { runId, status, nodeRuns[], progress }

GET    /api/runs/:runId/events           Run event stream (SSE)
  event types:
    - run_started / run_completed / run_failed
    - node_started / node_completed / node_failed
    - agent_message (streaming text delta)
    - tool_execution (tool call start/end)

GET    /api/runs                         Run history list
POST   /api/runs/:runId/cancel           Cancel run
```

### Streaming Strategy

- Agent streaming output (`message_update text_delta`) delivered via **SSE** — broad compatibility
- Workflow state changes (node start/complete) use the same SSE channel — unified event stream
- WebSocket reserved for bidirectional scenarios (e.g., mid-execution intervention)

## Web UI

### Admin Panel

```
┌──────────────────────────────────────────────────────────┐
│  Header: Navigation (Workflows / Agent Templates / Tools / Skills) │
├──────────────────────────────────────────────────────────┤
│                                                          │
│   ┌────────────┐  ┌─────────────────────────────────┐    │
│   │ Workflow   │  │     DAG Designer (Canvas)        │    │
│   │ List       │  │                                  │    │
│   │            │  │  [Start] ──→ [Agent: Analysis]   │    │
│   │ - Flow A   │  │                │                 │    │
│   │ - Flow B   │  │           ┌────┴────┐            │    │
│   │ - Flow C   │  │     [Router: Classify] [Logger]  │    │
│   │            │  │       /    \                     │    │
│   │ + New      │  │  [HandleA]  [HandleB]            │    │
│   │            │  │       \    /                     │    │
│   │            │  │      [Join: Merge]                │    │
│   │            │  │           │                      │    │
│   │            │  │        [End]                     │    │
│   │            │  └─────────────────────────────────┘    │
│   └────────────┘                                         │
│                                                          │
│   Properties Panel (selected node):                      │
│   ┌──────────────────────────┐                           │
│   │ Node: Agent: Code Review │                           │
│   │                          │                           │
│   │ Agent Template: [select] │                           │
│   │ Skills: [+ add]          │                           │
│   │ Tools:  [+ add]          │                           │
│   │                          │                           │
│   │ Input Mapping:           │                           │
│   │  user.input → node input │                           │
│   │  prev.output → node ctx  │                           │
│   │                          │                           │
│   │ Output Mapping:          │                           │
│   │  result.summary          │                           │
│   │                          │                           │
│   │ Timeout: [300]s  Retry:[0]│                          │
│   └──────────────────────────┘                           │
└──────────────────────────────────────────────────────────┘
```

### End User Chat

```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│  ┌─ Chat Area ──────────────────────────────────────┐   │
│  │                                                  │   │
│  │  👤 User: Review this PR                         │   │
│  │                                                  │   │
│  │  🤖 System: Triggered "Code Review" workflow     │   │
│  │                                                  │   │
│  │  ┌─ Progress ───────────────────────────────┐   │   │
│  │  │ ✅ Fetch Code → ⏳ Static Analysis → ⬜ Report│  │   │
│  │  └──────────────────────────────────────────┘   │   │
│  │                                                  │   │
│  │  🤖 Agent: Found 3 issues... (streaming)         │   │
│  │                                                  │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌─ Input ──────────────────────────────────────────┐   │
│  │ [Select Workflow ▼]  [message...]           [Send]│   │
│  └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

### Tech Stack

| Component | Recommendation |
|-----------|---------------|
| Framework | Next.js (App Router) |
| DAG Designer | ReactFlow |
| Chat Component | Custom (streaming message render, Markdown render) |
| State Management | Zustand |
| UI Library | shadcn/ui + Tailwind CSS |
| Real-time | EventSource (SSE) |

## Dependencies

- `@earendil-works/pi-coding-agent` — AgentSession lifecycle, tool system, event streaming
- `@earendil-works/pi-ai` — Model interaction layer
- `@earendil-works/pi-agent-core` — Agent state management
- Database — PostgreSQL (config, runs, logs) or SQLite for single-node deployment

## Future Considerations (not in scope)

- Multi-tenancy: team/organization isolation, resource quotas
- gRPC tool type support
- Webhook and cron trigger types
- Workflow versioning and rollback
- Credential/secrets management
- Agent-to-human handoff (escalation nodes)
- Publishable workflow marketplace

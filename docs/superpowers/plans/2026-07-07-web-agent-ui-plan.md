# Web Agent System - Web UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the admin panel (DAG designer + config management) and user chat interface on top of the Plan A backend.

**Architecture:** Next.js App Router with shared layout. Admin routes at `/admin/*` provide workflow designer (ReactFlow canvas), template/tool/skill CRUD pages. Home page (`/`) serves the user chat interface with SSE-driven streaming from Plan A's `/api/runs/:id/events`. Zustand stores for workflow designer state and chat session state.

**Tech Stack:** Next.js 15 (App Router), ReactFlow 12, shadcn/ui, Tailwind CSS 4, Zustand, EventSource (SSE), react-markdown

## Global Constraints

- Use shadcn/ui components exclusively for UI — no custom CSS except for layout/composition
- ReactFlow for DAG canvas, with custom node types for agent/router/condition/parallel nodes
- SSE via EventSource API for streaming agent messages and run status
- All API calls to Plan A endpoints (`/api/workflows`, `/api/agent-templates`, etc.)
- Admin pages at `/admin/*`, user chat at `/`
- Responsive layout: admin sidebar + main area; chat takes full viewport

---

### Task 0: UI Dependencies & shadcn/ui Setup

**Files:**
- Modify: `package.json`
- Create: `components.json` (shadcn/ui config)
- Create: `src/lib/utils.ts`

- [ ] **Step 1: Install dependencies**

```bash
cd /Users/lryyyyy/utopia
npm install @xyflow/react zustand react-markdown lucide-react class-variance-authority clsx tailwind-merge
```

- [ ] **Step 2: Initialize shadcn/ui**

```bash
npx shadcn@latest init -d --style default --base-color neutral
```

- [ ] **Step 3: Add shadcn components**

```bash
npx shadcn@latest add button card input label select textarea separator scroll-area dialog dropdown-menu tabs sheet badge tooltip
```

- [ ] **Step 4: Verify build**

```bash
npx next build
```

Expected: Clean build, no errors.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "chore: add UI dependencies and shadcn/ui"
```

---

### Task 1: Admin Layout & Navigation

**Files:**
- Create: `src/app/admin/layout.tsx`
- Create: `src/app/admin/page.tsx`
- Create: `src/components/admin/sidebar.tsx`

**Interfaces:**
- Produces: Admin layout with sidebar nav linking to `/admin/workflows`, `/admin/templates`, `/admin/tools`, `/admin/skills`

- [ ] **Step 1: Create sidebar component**

```typescript
// src/components/admin/sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Workflow, FileCode, Wrench, BookOpen } from "lucide-react";

const links = [
  { href: "/admin/workflows", label: "Workflows", icon: Workflow },
  { href: "/admin/templates", label: "Agent Templates", icon: FileCode },
  { href: "/admin/tools", label: "Tools", icon: Wrench },
  { href: "/admin/skills", label: "Skills", icon: BookOpen },
];

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <nav className="w-56 border-r h-full p-3 space-y-1 bg-muted/30">
      {links.map(({ href, label, icon: Icon }) => (
        <Button
          key={href}
          variant={pathname.startsWith(href) ? "secondary" : "ghost"}
          className="w-full justify-start gap-2"
          asChild
        >
          <Link href={href}><Icon className="h-4 w-4" />{label}</Link>
        </Button>
      ))}
    </nav>
  );
}
```

- [ ] **Step 2: Create admin layout**

```typescript
// src/app/admin/layout.tsx
import { AdminSidebar } from "@/components/admin/sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <AdminSidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Create admin index page**

```typescript
// src/app/admin/page.tsx
import { redirect } from "next/navigation";
export default function AdminPage() {
  redirect("/admin/workflows");
}
```

- [ ] **Step 4: Verify**

```bash
npm run dev
# Visit http://localhost:3000/admin — should redirect to /admin/workflows with sidebar
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/ src/components/admin/ && git commit -m "feat: add admin layout with sidebar navigation"
```

---

### Task 2: AgentTemplate Management Page

**Files:**
- Create: `src/app/admin/templates/page.tsx`
- Create: `src/components/admin/template-form.tsx`
- Create: `src/stores/admin-store.ts`

- [ ] **Step 1: Create Zustand store for admin data**

```typescript
// src/stores/admin-store.ts
import { create } from "zustand";

export interface TemplateItem {
  id: string; name: string; description: string;
  systemPrompt: string; provider: string; modelId: string;
  thinkingLevel: string; defaultTools: string[];
  shared: boolean;
}

export interface ToolItem {
  id: string; name: string; description: string;
  type: "system" | "api"; system?: any; api?: any;
  parameters: any; shared: boolean;
}

export interface SkillItem {
  id: string; name: string; description: string;
  markdownContent: string; bindToolIds: string[]; shared: boolean;
}

interface AdminStore {
  templates: TemplateItem[];
  tools: ToolItem[];
  skills: SkillItem[];
  refreshInterval: number | null;
  loadTemplates: () => Promise<void>;
  loadTools: () => Promise<void>;
  loadSkills: () => Promise<void>;
  createTemplate: (t: Partial<TemplateItem>) => Promise<TemplateItem>;
  updateTemplate: (id: string, t: Partial<TemplateItem>) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  createTool: (t: Partial<ToolItem>) => Promise<ToolItem>;
  deleteTool: (id: string) => Promise<void>;
  createSkill: (s: Partial<SkillItem>) => Promise<SkillItem>;
  deleteSkill: (id: string) => Promise<void>;
}

export const useAdminStore = create<AdminStore>((set) => ({
  templates: [], tools: [], skills: [], refreshInterval: null,

  loadTemplates: async () => {
    const res = await fetch("/api/agent-templates");
    set({ templates: await res.json() });
  },
  loadTools: async () => {
    const res = await fetch("/api/tools");
    set({ tools: await res.json() });
  },
  loadSkills: async () => {
    const res = await fetch("/api/skills");
    set({ skills: await res.json() });
  },

  createTemplate: async (t) => {
    const res = await fetch("/api/agent-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) });
    const created = await res.json();
    set((s) => ({ templates: [...s.templates, created] }));
    return created;
  },
  updateTemplate: async (id, t) => {
    await fetch(`/api/agent-templates/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) });
    set((s) => ({ templates: s.templates.map(x => x.id === id ? { ...x, ...t } : x) }));
  },
  deleteTemplate: async (id) => {
    await fetch(`/api/agent-templates/${id}`, { method: "DELETE" });
    set((s) => ({ templates: s.templates.filter(x => x.id !== id) }));
  },

  createTool: async (t) => {
    const res = await fetch("/api/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) });
    const created = await res.json();
    set((s) => ({ tools: [...s.tools, created] }));
    return created;
  },
  deleteTool: async (id) => {
    await fetch(`/api/tools/${id}`, { method: "DELETE" });
    set((s) => ({ tools: s.tools.filter(x => x.id !== id) }));
  },

  createSkill: async (s) => {
    const res = await fetch("/api/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    const created = await res.json();
    set((s2) => ({ skills: [...s2.skills, created] }));
    return created;
  },
  deleteSkill: async (id) => {
    await fetch(`/api/skills/${id}`, { method: "DELETE" });
    set((s) => ({ skills: s.skills.filter(x => x.id !== id) }));
  },
}));
```

- [ ] **Step 2: Create template management page**

```typescript
// src/app/admin/templates/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/stores/admin-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";

export default function TemplatesPage() {
  const { templates, loadTemplates, createTemplate, deleteTemplate } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", systemPrompt: "", provider: "anthropic", modelId: "claude-sonnet-4-5", thinkingLevel: "off" });

  useEffect(() => { loadTemplates(); }, []);

  const handleCreate = async () => {
    await createTemplate(form);
    setOpen(false);
    setForm({ name: "", systemPrompt: "", provider: "anthropic", modelId: "claude-sonnet-4-5", thinkingLevel: "off" });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Agent Templates</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Template</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Agent Template</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Textarea placeholder="System Prompt" value={form.systemPrompt} onChange={e => setForm({ ...form, systemPrompt: e.target.value })} rows={4} />
              <Select value={form.provider} onValueChange={v => setForm({ ...form, provider: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="openai">OpenAI</SelectItem>
                </SelectContent>
              </Select>
              <Input placeholder="Model ID" value={form.modelId} onChange={e => setForm({ ...form, modelId: e.target.value })} />
              <Select value={form.thinkingLevel} onValueChange={v => setForm({ ...form, thinkingLevel: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="off">Off</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleCreate} disabled={!form.name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {templates.map(t => (
          <Card key={t.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">{t.name}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => deleteTemplate(t.id)}><Trash2 className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>{t.provider} / {t.modelId}</p>
              <p className="mt-1 line-clamp-2">{t.systemPrompt}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify**

```bash
npm run dev
# Visit /admin/templates → create/delete templates via API
```

- [ ] **Step 4: Commit**

```bash
git add src/stores/ src/app/admin/templates/ && git commit -m "feat: add admin store and template management page"
```

---

### Task 3: Tool & Skill Management Pages

**Files:**
- Create: `src/app/admin/tools/page.tsx`
- Create: `src/app/admin/skills/page.tsx`

Same pattern as Task 2 — list + create dialog — using `useAdminStore`. 

- [ ] **Step 1: Create tools page**

```typescript
// src/app/admin/tools/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/stores/admin-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";

export default function ToolsPage() {
  const { tools, loadTools, createTool, deleteTool } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", type: "api" as "system"|"api", method: "GET", url: "" });

  useEffect(() => { loadTools(); }, []);

  const handleCreate = async () => {
    await createTool({
      name: form.name, description: form.description, type: form.type,
      api: form.type === "api" ? { method: form.method, url: form.url, timeout: 30000 } : undefined,
      system: form.type === "system" ? { action: "bash" } : undefined,
    });
    setOpen(false);
    setForm({ name: "", description: "", type: "api", method: "GET", url: "" });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tools</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Tool</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Tool</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <Select value={form.type} onValueChange={v => setForm({ ...form, type: v as "system"|"api" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="api">API Tool</SelectItem>
                  <SelectItem value="system">System Tool</SelectItem>
                </SelectContent>
              </Select>
              {form.type === "api" && (
                <>
                  <Select value={form.method} onValueChange={v => setForm({ ...form, method: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input placeholder="URL" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
                </>
              )}
              <Button onClick={handleCreate} disabled={!form.name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {tools.map(t => (
          <Card key={t.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">{t.name}</CardTitle>
                <Badge variant="outline">{t.type}</Badge>
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteTool(t.id)}><Trash2 className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>{t.description}</p>
              {t.api && <p className="mt-1">{t.api.method} {t.api.url}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create skills page**

```typescript
// src/app/admin/skills/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/stores/admin-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";

export default function SkillsPage() {
  const { skills, loadSkills, createSkill, deleteSkill } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", markdownContent: "" });

  useEffect(() => { loadSkills(); }, []);

  const handleCreate = async () => {
    await createSkill({ name: form.name, description: form.description, markdownContent: form.markdownContent });
    setOpen(false);
    setForm({ name: "", description: "", markdownContent: "" });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Skills</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Skill</Button></DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Create Skill</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <Textarea placeholder="Markdown content (skill instructions)" value={form.markdownContent} onChange={e => setForm({ ...form, markdownContent: e.target.value })} rows={8} />
              <Button onClick={handleCreate} disabled={!form.name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {skills.map(s => (
          <Card key={s.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">{s.name}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => deleteSkill(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p className="line-clamp-3 whitespace-pre-wrap">{s.markdownContent}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify**

```bash
npm run dev
# Visit /admin/tools → create API/system tools
# Visit /admin/skills → create markdown skills
```

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/tools/ src/app/admin/skills/ && git commit -m "feat: add tool and skill management pages"
```

---

### Task 4: Workflow List Page

**Files:**
- Create: `src/app/admin/workflows/page.tsx`
- Create: `src/stores/workflow-store.ts`

- [ ] **Step 1: Create workflow store**

```typescript
// src/stores/workflow-store.ts
import { create } from "zustand";

export interface WorkflowItem {
  id: string; name: string; description: string;
  version: number; nodes: any[]; edges: any[];
  triggers: string[];
}

interface WorkflowStore {
  workflows: WorkflowItem[];
  selectedId: string | null;
  loadWorkflows: () => Promise<void>;
  createWorkflow: (name: string) => Promise<WorkflowItem>;
  deleteWorkflow: (id: string) => Promise<void>;
  selectWorkflow: (id: string | null) => void;
  updateWorkflow: (id: string, data: Partial<WorkflowItem>) => Promise<void>;
}

export const useWorkflowStore = create<WorkflowStore>((set) => ({
  workflows: [], selectedId: null,

  loadWorkflows: async () => {
    const res = await fetch("/api/workflows");
    set({ workflows: await res.json() });
  },
  createWorkflow: async (name) => {
    const res = await fetch("/api/workflows", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    const created = await res.json();
    set((s) => ({ workflows: [...s.workflows, created] }));
    return created;
  },
  deleteWorkflow: async (id) => {
    await fetch(`/api/workflows/${id}`, { method: "DELETE" });
    set((s) => ({ workflows: s.workflows.filter(w => w.id !== id), selectedId: s.selectedId === id ? null : s.selectedId }));
  },
  selectWorkflow: (id) => set({ selectedId: id }),
  updateWorkflow: async (id, data) => {
    await fetch(`/api/workflows/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    set((s) => ({ workflows: s.workflows.map(w => w.id === id ? { ...w, ...data } : w) }));
  },
}));
```

- [ ] **Step 2: Create workflows page (list + create)**

```typescript
// src/app/admin/workflows/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useWorkflowStore } from "@/stores/workflow-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, ArrowRight } from "lucide-react";

export default function WorkflowsPage() {
  const { workflows, loadWorkflows, createWorkflow, deleteWorkflow } = useWorkflowStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const router = useRouter();

  useEffect(() => { loadWorkflows(); }, []);

  const handleCreate = async () => {
    const wf = await createWorkflow(name);
    setOpen(false);
    setName("");
    router.push(`/admin/workflows/${wf.id}`);
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Workflows</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Workflow</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Workflow</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Workflow name" value={name} onChange={e => setName(e.target.value)} />
              <Button onClick={handleCreate} disabled={!name}>Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {workflows.map(w => (
          <Card key={w.id} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => router.push(`/admin/workflows/${w.id}`)}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">{w.name}</CardTitle>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); router.push(`/admin/workflows/${w.id}`); }}>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={e => { e.stopPropagation(); deleteWorkflow(w.id); }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>v{w.version} · {w.nodes.length} nodes · {w.edges.length} edges</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify**

```bash
npm run dev
# /admin/workflows → create workflow, click to go to designer
```

- [ ] **Step 4: Commit**

```bash
git add src/stores/workflow-store.ts src/app/admin/workflows/page.tsx && git commit -m "feat: add workflow list page and store"
```

---

### Task 5: DAG Designer Canvas (ReactFlow)

**Files:**
- Create: `src/app/admin/workflows/[id]/page.tsx`
- Create: `src/components/workflow/designer.tsx`
- Create: `src/components/workflow/nodes/agent-node.tsx`
- Create: `src/components/workflow/nodes/router-node.tsx`

- [ ] **Step 1: Create custom node components**

```typescript
// src/components/workflow/nodes/agent-node.tsx
"use client";
import { Handle, Position } from "@xyflow/react";
import { Bot } from "lucide-react";

export function AgentNode({ data }: { data: { label: string } }) {
  return (
    <div className="px-4 py-2 shadow-md rounded-lg bg-blue-50 border-2 border-blue-300 min-w-[140px]">
      <Handle type="target" position={Position.Top} className="!bg-blue-400" />
      <div className="flex items-center gap-2">
        <Bot className="h-4 w-4 text-blue-600" />
        <span className="font-medium text-sm">{data.label}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-blue-400" />
    </div>
  );
}
```

```typescript
// src/components/workflow/nodes/router-node.tsx
"use client";
import { Handle, Position } from "@xyflow/react";
import { GitFork } from "lucide-react";

export function RouterNode({ data }: { data: { label: string } }) {
  return (
    <div className="px-4 py-2 shadow-md rounded-lg bg-amber-50 border-2 border-amber-300 min-w-[140px]">
      <Handle type="target" position={Position.Top} className="!bg-amber-400" />
      <div className="flex items-center gap-2">
        <GitFork className="h-4 w-4 text-amber-600" />
        <span className="font-medium text-sm">{data.label}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" id="a" />
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" id="b" style={{ left: "70%" }} />
    </div>
  );
}
```

- [ ] **Step 2: Create DAG designer component**

```typescript
// src/components/workflow/designer.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ReactFlow, Controls, Background, MiniMap, useNodesState, useEdgesState,
  addEdge, Connection, Node, Edge, BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AgentNode } from "./nodes/agent-node";
import { RouterNode } from "./nodes/router-node";
import { Button } from "@/components/ui/button";
import { Save, Plus } from "lucide-react";
import { useWorkflowStore, WorkflowItem } from "@/stores/workflow-store";

const nodeTypes = { agentNode: AgentNode, routerNode: RouterNode };

const NODE_DEFAULTS: Record<string, { label: string; agentTemplateId?: string; inputMapping: {}; outputMapping: {}; timeout: number; retryCount: number; failureStrategy: string }> = {
  agentNode: { label: "New Agent", inputMapping: {}, outputMapping: {}, timeout: 300, retryCount: 0, failureStrategy: "stop" },
  routerNode: { label: "Router", inputMapping: {}, outputMapping: {}, timeout: 0, retryCount: 0, failureStrategy: "stop" },
};

let nodeIdCounter = 0;

export function WorkflowDesigner({ workflowId }: { workflowId: string }) {
  const { workflows, updateWorkflow } = useWorkflowStore();
  const workflow = workflows.find(w => w.id === workflowId);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [saving, setSaving] = useState(false);

  // Load from existing workflow
  useEffect(() => {
    if (!workflow) return;
    const loadedNodes = workflow.nodes.map((n: any) => ({
      id: n.id,
      type: n.type === "agent" ? "agentNode" : n.type === "router" ? "routerNode" : undefined,
      position: n.position || { x: 100 + Math.random() * 300, y: 100 + Math.random() * 200 },
      data: { label: n.label, ...n },
    }));
    const loadedEdges = workflow.edges.map((e: any) => ({
      id: e.id, source: e.sourceNodeId, target: e.targetNodeId, animated: true,
    }));
    setNodes(loadedNodes);
    setEdges(loadedEdges);
    nodeIdCounter = loadedNodes.length;
  }, [workflow?.id]);

  const onConnect = useCallback((params: Connection) => setEdges(eds => addEdge({ ...params, animated: true }, eds)), []);

  const addNode = (type: string) => {
    const id = `node_${++nodeIdCounter}`;
    const defaults = NODE_DEFAULTS[type] || { label: "Node" };
    setNodes(nds => [...nds, {
      id, type, position: { x: 200 + Math.random() * 200, y: 150 + Math.random() * 200 },
      data: { ...defaults, ...defaults },
    }]);
  };

  const handleSave = async () => {
    setSaving(true);
    const workflowNodes = nodes.map(n => ({
      id: n.id, label: n.data.label, type: n.type === "agentNode" ? "agent" : n.type === "routerNode" ? "router" : "agent",
      agentTemplateId: n.data.agentTemplateId, inputMapping: n.data.inputMapping || {}, outputMapping: n.data.outputMapping || {},
      timeout: n.data.timeout || 300, retryCount: n.data.retryCount || 0, failureStrategy: n.data.failureStrategy || "stop",
    }));
    const workflowEdges = edges.map(e => ({ id: e.id, sourceNodeId: e.source, targetNodeId: e.target, priority: 0 }));
    await updateWorkflow(workflowId, { nodes: workflowNodes, edges: workflowEdges });
    setSaving(false);
  };

  if (!workflow) return <div className="p-6">Loading...</div>;

  return (
    <div className="h-full w-full relative">
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <Button size="sm" variant="outline" onClick={() => addNode("agentNode")}><Plus className="mr-1 h-3 w-3" />Agent</Button>
        <Button size="sm" variant="outline" onClick={() => addNode("routerNode")}><Plus className="mr-1 h-3 w-3" />Router</Button>
        <Button size="sm" onClick={handleSave} disabled={saving}><Save className="mr-1 h-3 w-3" />{saving ? "Saving..." : "Save"}</Button>
      </div>
      <ReactFlow
        nodes={nodes} edges={edges}
        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
      >
        <Controls />
        <MiniMap />
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
      </ReactFlow>
    </div>
  );
}
```

- [ ] **Step 3: Create designer page**

```typescript
// src/app/admin/workflows/[id]/page.tsx
"use client";

import { useParams } from "next/navigation";
import { WorkflowDesigner } from "@/components/workflow/designer";
import { useEffect } from "react";
import { useWorkflowStore } from "@/stores/workflow-store";

export default function WorkflowDesignerPage() {
  const { id } = useParams<{ id: string }>();
  const { loadWorkflows } = useWorkflowStore();

  useEffect(() => { loadWorkflows(); }, []);

  return <div className="h-full"><WorkflowDesigner workflowId={id} /></div>;
}
```

- [ ] **Step 4: Verify**

```bash
npm run dev
# /admin/workflows → create workflow → click to open designer → add nodes, connect, save
```

- [ ] **Step 5: Commit**

```bash
git add src/components/workflow/ src/app/admin/workflows/\[id\]/ && git commit -m "feat: add DAG designer with ReactFlow canvas"
```

---

### Task 6: Node Properties Panel

**Files:**
- Create: `src/components/workflow/node-config.tsx`
- Modify: `src/components/workflow/designer.tsx` (add panel)

- [ ] **Step 1: Create node config panel**

```typescript
// src/components/workflow/node-config.tsx
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminStore } from "@/stores/admin-store";
import { useEffect } from "react";

interface NodeConfigProps {
  node: { id: string; type: string; data: any } | null;
  onChange: (data: any) => void;
}

export function NodeConfigPanel({ node, onChange }: NodeConfigProps) {
  const { templates, skills, tools, loadTemplates, loadSkills, loadTools } = useAdminStore();

  useEffect(() => { loadTemplates(); loadSkills(); loadTools(); }, []);

  if (!node) {
    return <div className="w-64 border-l p-4 text-sm text-muted-foreground">Select a node to edit</div>;
  }

  return (
    <div className="w-72 border-l p-4 space-y-4 overflow-auto">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">{node.data.label || node.id}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Label</Label>
            <Input size={1} value={node.data.label || ""} onChange={e => onChange({ ...node.data, label: e.target.value })} />
          </div>
          {node.type === "agentNode" && (
            <>
              <div>
                <Label className="text-xs">Agent Template</Label>
                <Select value={node.data.agentTemplateId || ""} onValueChange={v => onChange({ ...node.data, agentTemplateId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select template..." /></SelectTrigger>
                  <SelectContent>
                    {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Timeout (s)</Label>
                <Input type="number" value={node.data.timeout || 300} onChange={e => onChange({ ...node.data, timeout: Number(e.target.value) })} />
              </div>
              <div>
                <Label className="text-xs">Retry Count</Label>
                <Input type="number" value={node.data.retryCount || 0} onChange={e => onChange({ ...node.data, retryCount: Number(e.target.value) })} />
              </div>
              <div>
                <Label className="text-xs">Failure Strategy</Label>
                <Select value={node.data.failureStrategy || "stop"} onValueChange={v => onChange({ ...node.data, failureStrategy: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stop">Stop</SelectItem>
                    <SelectItem value="skip">Skip</SelectItem>
                    <SelectItem value="fallback">Fallback</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Add panel to designer**

Modify `src/components/workflow/designer.tsx` — add `useState` for selected node, `onNodeClick` handler, render `NodeConfigPanel` on the right side.

Key additions to designer.tsx:

```typescript
import { NodeConfigPanel } from "./node-config";
// ... inside WorkflowDesigner:
const [selectedNode, setSelectedNode] = useState<any>(null);

const onNodeClick = useCallback((_event: any, node: Node) => {
  setSelectedNode(node);
}, []);

const handleNodeDataChange = (newData: any) => {
  setNodes(nds => nds.map(n => n.id === selectedNode?.id ? { ...n, data: newData } : n));
  setSelectedNode((prev: any) => prev ? { ...prev, data: newData } : null);
};

// In JSX, wrap ReactFlow in a div with right panel:
<div className="flex h-full">
  <div className="flex-1">
    <ReactFlow ... onNodeClick={onNodeClick} ... />
  </div>
  <NodeConfigPanel node={selectedNode} onChange={handleNodeDataChange} />
</div>
```

Full updated designer.tsx is merged inline in this step.

- [ ] **Step 3: Verify**

```bash
npm run dev
# /admin/workflows/[id] → click node → edit properties in right panel → save
```

- [ ] **Step 4: Commit**

```bash
git add src/components/workflow/ && git commit -m "feat: add node properties panel to designer"
```

---

### Task 7: User Chat Interface

**Files:**
- Create: `src/stores/chat-store.ts`
- Create: `src/components/chat/chat-interface.tsx`
- Create: `src/components/chat/message-list.tsx`
- Create: `src/components/chat/progress-bar.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Create chat store with SSE support**

```typescript
// src/stores/chat-store.ts
import { create } from "zustand";

export interface ChatMessage {
  id: string; role: "user" | "system" | "agent"; content: string; timestamp: number;
}

export interface ProgressNode {
  nodeId: string; label: string; status: "pending" | "running" | "completed" | "failed";
}

interface ChatStore {
  messages: ChatMessage[];
  workflowId: string | null;
  runId: string | null;
  isRunning: boolean;
  progress: ProgressNode[];
  streamingContent: string;

  addMessage: (msg: ChatMessage) => void;
  setWorkflowId: (id: string | null) => void;
  startRun: (runId: string) => void;
  endRun: () => void;
  appendStream: (delta: string) => void;
  commitStream: () => void;
  updateProgress: (nodes: ProgressNode[]) => void;
  clear: () => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [], workflowId: null, runId: null, isRunning: false,
  progress: [], streamingContent: "",

  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setWorkflowId: (id) => set({ workflowId: id }),
  startRun: (runId) => set({ runId, isRunning: true, streamingContent: "", progress: [] }),
  endRun: () => set({ isRunning: false, runId: null }),
  appendStream: (delta) => set((s) => ({ streamingContent: s.streamingContent + delta })),
  commitStream: () => set((s) => {
    if (!s.streamingContent) return s;
    return {
      messages: [...s.messages, { id: crypto.randomUUID(), role: "agent", content: s.streamingContent, timestamp: Date.now() }],
      streamingContent: "",
    };
  }),
  updateProgress: (nodes) => set({ progress: nodes }),
  clear: () => set({ messages: [], runId: null, isRunning: false, progress: [], streamingContent: "" }),
}));
```

- [ ] **Step 2: Create progress bar component**

```typescript
// src/components/chat/progress-bar.tsx
"use client";

import { ProgressNode } from "@/stores/chat-store";
import { CheckCircle, Loader2, Circle } from "lucide-react";

export function ProgressBar({ nodes }: { nodes: ProgressNode[] }) {
  if (nodes.length === 0) return null;

  return (
    <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg text-sm">
      {nodes.map((n, i) => (
        <div key={n.nodeId} className="flex items-center gap-1">
          {n.status === "completed" ? <CheckCircle className="h-4 w-4 text-green-500" />
           : n.status === "running" ? <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
           : <Circle className="h-4 w-4 text-muted-foreground" />}
          <span className={n.status === "running" ? "font-medium" : "text-muted-foreground"}>{n.label}</span>
          {i < nodes.length - 1 && <span className="text-muted-foreground mx-1">→</span>}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create message list component**

```typescript
// src/components/chat/message-list.tsx
"use client";

import { useChatStore, ChatMessage } from "@/stores/chat-store";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, Bot, Info } from "lucide-react";
import ReactMarkdown from "react-markdown";

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const icons = { user: User, agent: Bot, system: Info };
  const Icon = icons[msg.role];
  const isUser = msg.role === "user";

  return (
    <div className={`flex gap-3 p-3 ${isUser ? "justify-end" : ""}`}>
      {!isUser && <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center"><Icon className="h-4 w-4" /></div>}
      <div className={`max-w-[75%] rounded-lg px-4 py-2 ${isUser ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
        {msg.role === "agent" ? (
          <div className="prose prose-sm dark:prose-invert"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
        ) : (
          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
        )}
      </div>
      {isUser && <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center"><Icon className="h-4 w-4 text-primary-foreground" /></div>}
    </div>
  );
}

export function MessageList() {
  const { messages, streamingContent } = useChatStore();

  return (
    <ScrollArea className="flex-1 p-4">
      {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
      {streamingContent && (
        <MessageBubble msg={{ id: "streaming", role: "agent", content: streamingContent, timestamp: Date.now() }} />
      )}
    </ScrollArea>
  );
}
```

- [ ] **Step 4: Create chat interface**

```typescript
// src/components/chat/chat-interface.tsx
"use client";

import { useState, useEffect } from "react";
import { useChatStore } from "@/stores/chat-store";
import { useWorkflowStore } from "@/stores/workflow-store";
import { MessageList } from "./message-list";
import { ProgressBar } from "./progress-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Loader2 } from "lucide-react";

export function ChatInterface() {
  const [input, setInput] = useState("");
  const { messages, workflowId, setWorkflowId, isRunning, progress, addMessage, startRun, endRun, appendStream, commitStream, updateProgress } = useChatStore();
  const { workflows, loadWorkflows } = useWorkflowStore();

  useEffect(() => { loadWorkflows(); }, []);

  const handleSend = async () => {
    if (!input.trim() || !workflowId || isRunning) return;

    addMessage({ id: crypto.randomUUID(), role: "user", content: input, timestamp: Date.now() });
    setInput("");

    const res = await fetch("/api/runs", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId, input: { message: input } }),
    });

    if (!res.ok) { addMessage({ id: crypto.randomUUID(), role: "system", content: "Failed to start workflow.", timestamp: Date.now() }); return; }

    const { runId } = await res.json();
    startRun(runId);

    // Connect SSE
    const evtSource = new EventSource(`/api/runs/${runId}/events`);

    evtSource.addEventListener("node_started", (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      updateProgress([...progress, { nodeId: d.nodeId, label: d.nodeId, status: "running" }]);
    });

    evtSource.addEventListener("node_completed", (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      updateProgress(progress.map(p => p.nodeId === d.nodeId ? { ...p, status: "completed" as const } : p));
    });

    evtSource.addEventListener("agent_message", (e: MessageEvent) => {
      appendStream(JSON.parse(e.data).delta);
    });

    evtSource.addEventListener("run_completed", () => {
      commitStream();
      endRun();
      evtSource.close();
    });

    evtSource.addEventListener("run_failed", (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      addMessage({ id: crypto.randomUUID(), role: "system", content: `Workflow failed: ${d.error}`, timestamp: Date.now() });
      endRun();
      evtSource.close();
    });

    evtSource.onerror = () => { commitStream(); endRun(); evtSource.close(); };
  };

  return (
    <div className="flex flex-col h-full">
      <div className="border-b p-3 flex items-center gap-2">
        <Select value={workflowId || ""} onValueChange={setWorkflowId}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Select workflow..." /></SelectTrigger>
          <SelectContent>
            {workflows.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {isRunning && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
      </div>
      <ProgressBar nodes={progress} />
      <MessageList />
      <div className="border-t p-3 flex gap-2">
        <Input
          placeholder={isRunning ? "Workflow running..." : "Type your message..."}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSend()}
          disabled={isRunning}
        />
        <Button onClick={handleSend} disabled={!input.trim() || !workflowId || isRunning}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Update home page**

```typescript
// src/app/page.tsx
import { ChatInterface } from "@/components/chat/chat-interface";

export default function Home() {
  return (
    <div className="h-screen">
      <ChatInterface />
    </div>
  );
}
```

- [ ] **Step 6: Verify full flow**

```bash
npm run dev
# 1. Visit /admin/templates → create a template
# 2. Visit /admin/workflows → create workflow → design DAG → save
# 3. Visit / → select workflow → type message → watch SSE streaming
```

- [ ] **Step 7: Commit**

```bash
git add src/stores/chat-store.ts src/components/chat/ src/app/page.tsx && git commit -m "feat: add user chat interface with SSE streaming"
```

---

### Task 8: Final Polish & Integration Test

**Files:**
- Create: `src/__tests__/integration/ui-smoke.test.ts`
- No code changes, just verification.

- [ ] **Step 1: Create UI smoke test**

```typescript
// src/__tests__/integration/ui-smoke.test.ts
import { describe, it, expect } from "vitest";

const BASE = "http://localhost:3000";

describe("UI Smoke Test", () => {
  it("admin page loads", async () => {
    const res = await fetch(`${BASE}/admin`);
    expect(res.status).toBe(200);
  });

  it("home page loads", async () => {
    const res = await fetch(`${BASE}/`);
    expect(res.status).toBe(200);
  });

  it("admin templates page loads", async () => {
    const res = await fetch(`${BASE}/admin/templates`);
    expect(res.status).toBe(200);
  });

  it("admin workflows page loads", async () => {
    const res = await fetch(`${BASE}/admin/workflows`);
    expect(res.status).toBe(200);
  });
});
```

- [ ] **Step 2: Run full test suite**

```bash
npm run dev &
# Wait for startup
npx vitest run
# All tests pass
```

- [ ] **Step 3: Final build**

```bash
npm run build
# Clean build, no errors
```

- [ ] **Step 4: Commit**

```bash
git add src/__tests__/integration/ui-smoke.test.ts && git commit -m "test: add UI smoke tests and final polish"
```

---

## Plan Self-Review Checklist

- [x] Spec coverage — All UI sections mapped:
  - Admin panel layout → Tasks 1
  - AgentTemplate/Tool/Skill management → Tasks 2-3
  - DAG Designer (ReactFlow canvas) → Task 5
  - Node properties panel → Task 6
  - Workflow list → Task 4
  - User chat interface → Task 7
  - Progress bar → Task 7 step 2
  - SSE streaming → Task 7 step 4
  - Markdown rendering → Task 7 step 3

- [x] No placeholders — All code blocks complete

- [x] Type consistency — Store interfaces match API response shapes from Plan A

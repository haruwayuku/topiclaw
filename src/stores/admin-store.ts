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
  loadTemplates: () => Promise<void>;
  loadTools: () => Promise<void>;
  loadSkills: () => Promise<void>;
  createTemplate: (t: Partial<TemplateItem>) => Promise<TemplateItem>;
  deleteTemplate: (id: string) => Promise<void>;
  createTool: (t: Partial<ToolItem>) => Promise<ToolItem>;
  deleteTool: (id: string) => Promise<void>;
  createSkill: (s: Partial<SkillItem>) => Promise<SkillItem>;
  deleteSkill: (id: string) => Promise<void>;
}

export const useAdminStore = create<AdminStore>((set) => ({
  templates: [], tools: [], skills: [],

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

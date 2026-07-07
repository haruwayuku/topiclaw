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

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

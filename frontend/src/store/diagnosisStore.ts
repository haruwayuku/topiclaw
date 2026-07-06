import { create } from 'zustand'
import type { DiagnosisStep, EvidenceItem, RootCause, DiagnosisReport, ChatMessage, AgentResultMessage } from '../types'

interface DiagnosisState {
  // Session
  sessionId: string | null
  bagId: string | null
  bagName: string | null

  // Chat
  messages: ChatMessage[]

  // Diagnosis progress
  planSteps: DiagnosisStep[]
  evidenceChain: EvidenceItem[]
  rootCause: RootCause | null
  report: DiagnosisReport | null
  errors: string[]

  // Agent activity log
  agentActions: Array<{ agent: string; action: string; timestamp: string }>
  agentResults: AgentResultMessage[]

  // Status
  isDiagnosing: boolean

  // Actions
  setSession: (id: string) => void
  setBag: (id: string, name: string) => void
  addMessage: (msg: ChatMessage) => void
  setPlanSteps: (steps: DiagnosisStep[]) => void
  updatePlanStep: (id: string, status: DiagnosisStep['status']) => void
  addAgentAction: (action: { agent: string; action: string; timestamp: string }) => void
  addAgentResult: (result: AgentResultMessage) => void
  addEvidence: (item: EvidenceItem) => void
  setRootCause: (rc: RootCause) => void
  setReport: (report: DiagnosisReport) => void
  addError: (error: string) => void
  setDiagnosing: (v: boolean) => void
  reset: () => void
}

const initialState = {
  sessionId: null,
  bagId: null,
  bagName: null,
  messages: [],
  planSteps: [],
  evidenceChain: [],
  rootCause: null,
  report: null,
  errors: [],
  agentActions: [],
  agentResults: [],
  isDiagnosing: false,
}

export const useDiagnosisStore = create<DiagnosisState>((set) => ({
  ...initialState,

  setSession: (id) => set({ sessionId: id }),
  setBag: (id, name) => set({ bagId: id, bagName: name }),

  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),

  setPlanSteps: (steps) => set({ planSteps: steps }),
  updatePlanStep: (id, status) =>
    set((s) => ({
      planSteps: s.planSteps.map((st) => (st.id === id ? { ...st, status } : st)),
    })),

  addAgentAction: (action) =>
    set((s) => ({ agentActions: [...s.agentActions, action] })),

  addAgentResult: (result) =>
    set((s) => ({ agentResults: [...s.agentResults, result] })),

  addEvidence: (item) =>
    set((s) => ({ evidenceChain: [...s.evidenceChain, item] })),

  setRootCause: (rc) => set({ rootCause: rc }),
  setReport: (report) => set({ report, isDiagnosing: false }),

  addError: (error) => set((s) => ({ errors: [...s.errors, error] })),

  setDiagnosing: (v) => set({ isDiagnosing: v }),
  reset: () => set(initialState),
}))

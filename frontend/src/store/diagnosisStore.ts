import { create } from 'zustand'
import type {
  DiagnosisStep,
  AgentActionMessage,
  AgentResultMessage,
  EvidenceItem,
  RootCause,
  DiagnosisReport,
} from '../types'

interface DiagnosisState {
  steps: DiagnosisStep[]
  agentActions: AgentActionMessage[]
  agentResults: AgentResultMessage[]
  evidence: EvidenceItem[]
  rootCause: RootCause | null
  report: DiagnosisReport | null
  errors: string[]
  isDiagnosing: boolean

  setPlanSteps: (steps: DiagnosisStep[]) => void
  addAgentAction: (action: AgentActionMessage) => void
  addAgentResult: (result: AgentResultMessage) => void
  addEvidence: (item: EvidenceItem) => void
  setRootCause: (finding: RootCause) => void
  setReport: (report: DiagnosisReport) => void
  addError: (message: string) => void
  reset: () => void
}

const initialState = {
  steps: [],
  agentActions: [],
  agentResults: [],
  evidence: [],
  rootCause: null,
  report: null,
  errors: [],
  isDiagnosing: false,
}

export const useDiagnosisStore = create<DiagnosisState>((set) => ({
  ...initialState,

  setPlanSteps: (steps) => set({ steps, isDiagnosing: true }),

  addAgentAction: (action) =>
    set((state) => ({ agentActions: [...state.agentActions, action] })),

  addAgentResult: (result) =>
    set((state) => ({ agentResults: [...state.agentResults, result] })),

  addEvidence: (item) =>
    set((state) => ({ evidence: [...state.evidence, item] })),

  setRootCause: (finding) => set({ rootCause: finding }),

  setReport: (report) => set({ report, isDiagnosing: false }),

  addError: (message) =>
    set((state) => ({ errors: [...state.errors, message] })),

  reset: () => set(initialState),
}))

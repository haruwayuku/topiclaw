import { describe, it, expect } from 'vitest'
import { useDiagnosisStore } from '../../src/store/diagnosisStore'

describe('diagnosisStore', () => {
  it('initializes with default state', () => {
    const state = useDiagnosisStore.getState()
    expect(state.sessionId).toBeNull()
    expect(state.messages).toHaveLength(0)
    expect(state.planSteps).toHaveLength(0)
    expect(state.isDiagnosing).toBe(false)
  })

  it('sets session and bag', () => {
    const { setSession, setBag } = useDiagnosisStore.getState()
    setSession('sess_123')
    setBag('bag_456', 'test.bag')
    const state = useDiagnosisStore.getState()
    expect(state.sessionId).toBe('sess_123')
    expect(state.bagId).toBe('bag_456')
    expect(state.bagName).toBe('test.bag')
  })

  it('adds messages', () => {
    const { addMessage } = useDiagnosisStore.getState()
    addMessage({ id: '1', role: 'user', content: 'hello', timestamp: new Date().toISOString() })
    addMessage({ id: '2', role: 'agent', content: 'analyzing...', timestamp: new Date().toISOString() })
    expect(useDiagnosisStore.getState().messages).toHaveLength(2)
  })

  it('tracks plan steps and evidence', () => {
    const { setPlanSteps, addEvidence, setRootCause } = useDiagnosisStore.getState()
    setPlanSteps([
      { id: '1', agent: 'bag_scanner', action: 'list', description: 'List topics', status: 'completed', depends_on: [] },
    ])
    addEvidence({ step: 1, agent: 'bag_scanner', finding: 'Anomaly detected', confidence: 0.95 })

    const state = useDiagnosisStore.getState()
    expect(state.planSteps).toHaveLength(1)
    expect(state.evidenceChain).toHaveLength(1)
  })

  it('resets to initial state', () => {
    const { setSession, reset } = useDiagnosisStore.getState()
    setSession('abc')
    reset()
    expect(useDiagnosisStore.getState().sessionId).toBeNull()
  })
})

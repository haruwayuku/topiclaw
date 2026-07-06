import { useEffect } from 'react'
import { useDiagnosisStore } from '../store/diagnosisStore'
import type { WSMessage, PlanMessage, AgentResultMessage, EvidenceMessage, RootCauseMessage, ReportMessage } from '../types'
import { DiagnosisWS } from '../api/websocket'

export function useDiagnosis(wsRef: React.MutableRefObject<DiagnosisWS | null>) {
  const store = useDiagnosisStore()

  useEffect(() => {
    const ws = wsRef.current
    if (!ws) return

    return ws.onMessage((msg: WSMessage) => {
      switch (msg.type) {
        case 'plan':
          store.setPlanSteps((msg as PlanMessage).steps)
          break
        case 'agent_action':
          store.addAgentAction(msg as any)
          break
        case 'agent_result':
          store.addAgentResult(msg as AgentResultMessage)
          break
        case 'evidence':
          store.addEvidence((msg as EvidenceMessage).item)
          break
        case 'root_cause':
          store.setRootCause((msg as RootCauseMessage).finding)
          break
        case 'report':
          store.setReport((msg as ReportMessage).report)
          break
        case 'error':
          store.addError((msg as any).message)
          break
      }
    })
  }, [wsRef, store])
}

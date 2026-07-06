import { useCallback, useEffect } from 'react'
import './App.css'
import { ThreePanel } from './components/layout/ThreePanel'
import { ChatPanel } from './components/layout/ChatPanel'
import { MainArea } from './components/layout/MainArea'
import { ContextPanel } from './components/layout/ContextPanel'
import { BagUpload } from './components/upload/BagUpload'
import { MiniTopology } from './components/topology/MiniTopology'
import { DiagnosisReport } from './components/report/DiagnosisReport'
import { useWebSocket } from './hooks/useWebSocket'
import { useDiagnosis } from './hooks/useDiagnosis'
import { useDiagnosisStore } from './store/diagnosisStore'
import { api } from './api/client'

function App() {
  const sessionId = useDiagnosisStore((s) => s.sessionId)
  const setSession = useDiagnosisStore((s) => s.setSession)
  const addMessage = useDiagnosisStore((s) => s.addMessage)
  const isDiagnosing = useDiagnosisStore((s) => s.isDiagnosing)
  const setDiagnosing = useDiagnosisStore((s) => s.setDiagnosing)
  const report = useDiagnosisStore((s) => s.report)

  const { wsRef, status, send } = useWebSocket(sessionId)
  useDiagnosis(wsRef)

  // Create session on mount
  useEffect(() => {
    api.createSession().then((s) => setSession(s.id)).catch(console.error)
  }, [setSession])

  const handleSend = useCallback((text: string) => {
    const msgId = Date.now().toString()
    addMessage({ id: msgId, role: 'user', content: text, timestamp: new Date().toISOString() })
    setDiagnosing(true)
    send(text)
  }, [addMessage, send, setDiagnosing])

  const left = (
    <ChatPanel onSend={handleSend} isDiagnosing={isDiagnosing} />
  )

  const center = report ? (
    <DiagnosisReport report={report} />
  ) : (
    <MainArea />
  )

  const right = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <ContextPanel />
      {sessionId && <BagUpload sessionId={sessionId} />}
      <MiniTopology />
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
        WS: {status}
      </div>
    </div>
  )

  return (
    <div className="app">
      <header className="app-header">
        <h1>TopicLaw</h1>
        <span className="app-subtitle">Topic Diagnostic Platform</span>
      </header>
      <ThreePanel left={left} center={center} right={right} />
    </div>
  )
}

export default App

import { useDiagnosisStore } from '../../store/diagnosisStore'

export function ContextPanel() {
  const bagName = useDiagnosisStore((s) => s.bagName)
  const sessionId = useDiagnosisStore((s) => s.sessionId)
  const agentActions = useDiagnosisStore((s) => s.agentActions)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Session
        </h3>
        <div style={{ fontSize: '13px', color: 'var(--color-text)' }}>
          {sessionId ? <div>ID: {sessionId}</div> : <div style={{ color: 'var(--color-text-muted)' }}>No active session</div>}
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Bag File
        </h3>
        <div style={{ fontSize: '13px', color: 'var(--color-text)' }}>
          {bagName || <span style={{ color: 'var(--color-text-muted)' }}>No bag uploaded</span>}
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Agent Activity
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {agentActions.length === 0 && (
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Waiting...</div>
          )}
          {agentActions.map((a, i) => (
            <div key={i} style={{ fontSize: '12px', color: 'var(--color-text)', display: 'flex', gap: '6px' }}>
              <span style={{ color: 'var(--color-primary)' }}>{a.agent}</span>
              <span style={{ color: 'var(--color-text-muted)' }}>{a.action}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

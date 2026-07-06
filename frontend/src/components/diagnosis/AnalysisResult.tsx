interface Props {
  agent: string
  result: Record<string, unknown>
}

export function AnalysisResult({ agent, result }: Props) {
  return (
    <div style={{
      padding: '12px',
      borderRadius: '6px',
      background: 'var(--color-bg)',
      border: '1px solid var(--color-border)',
      fontSize: '12px',
      fontFamily: 'monospace',
    }}>
      <div style={{ color: 'var(--color-primary)', marginBottom: '6px', fontWeight: 600 }}>
        {agent} result:
      </div>
      <pre style={{
        margin: 0,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        color: 'var(--color-text)',
        lineHeight: '1.5',
      }}>
        {JSON.stringify(result, null, 2)}
      </pre>
    </div>
  )
}

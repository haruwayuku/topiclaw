import type { RootCause } from '../../types'

interface Props {
  rootCause: RootCause
}

export function RootCauseCard({ rootCause }: Props) {
  const confidencePct = Math.round(rootCause.confidence * 100)

  return (
    <div style={{
      padding: '16px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '2px solid var(--color-danger)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-danger)' }}>
          🔍 Root Cause Identified
        </h3>
        <span style={{
          padding: '2px 8px',
          borderRadius: '4px',
          background: confidencePct > 80 ? 'var(--color-danger)' : 'var(--color-warning)',
          color: '#000',
          fontSize: '12px',
          fontWeight: 600,
        }}>
          {confidencePct}% confidence
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>Module: </span>
          <span style={{ fontWeight: 600 }}>{rootCause.module}</span>
        </div>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>Topic: </span>
          <code style={{
            padding: '2px 6px', borderRadius: '3px',
            background: 'var(--color-bg)', fontSize: '12px',
          }}>
            {rootCause.topic}
          </code>
        </div>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>Type: </span>
          <span>{rootCause.cause_type}</span>
        </div>
        <div style={{
          padding: '10px',
          borderRadius: '6px',
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          lineHeight: '1.6',
        }}>
          {rootCause.detail}
        </div>
        {rootCause.recommendation && (
          <div style={{
            padding: '10px',
            borderRadius: '6px',
            background: 'rgba(108, 140, 255, 0.1)',
            border: '1px solid var(--color-primary)',
            lineHeight: '1.6',
          }}>
            <div style={{ fontWeight: 600, marginBottom: '4px', color: 'var(--color-primary)' }}>
              💡 Recommendation
            </div>
            {rootCause.recommendation}
          </div>
        )}
      </div>
    </div>
  )
}

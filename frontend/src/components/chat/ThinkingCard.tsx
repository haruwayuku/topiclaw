import { useState } from 'react'

interface Props {
  thinking: string
}

export function ThinkingCard({ thinking }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div style={{ marginBottom: '8px' }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--color-text-muted)',
          fontSize: '12px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        <span>{expanded ? '▼' : '▶'}</span>
        <span>Thinking...</span>
      </button>
      {expanded && (
        <div style={{
          marginTop: '4px',
          padding: '8px 12px',
          borderRadius: '6px',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          fontSize: '12px',
          color: 'var(--color-text-muted)',
          whiteSpace: 'pre-wrap',
          lineHeight: '1.5',
        }}>
          {thinking}
        </div>
      )}
    </div>
  )
}

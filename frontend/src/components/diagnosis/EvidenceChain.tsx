import type { EvidenceItem } from '../../types'

interface Props {
  items: EvidenceItem[]
}

export function EvidenceChain({ items }: Props) {
  return (
    <div style={{
      padding: '16px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
    }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Evidence Chain</h3>
      <div style={{ position: 'relative', paddingLeft: '20px' }}>
        {/* Timeline line */}
        <div style={{
          position: 'absolute', left: '7px', top: '4px', bottom: '4px',
          width: '2px', background: 'var(--color-border)',
        }} />
        {items.map((item, i) => (
          <div key={i} style={{
            position: 'relative', marginBottom: '12px', paddingLeft: '20px',
          }}>
            {/* Timeline dot */}
            <div style={{
              position: 'absolute', left: '-24px', top: '4px',
              width: '10px', height: '10px', borderRadius: '50%',
              background: 'var(--color-primary)',
              border: '2px solid var(--color-surface)',
            }} />
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '2px' }}>
              Step {item.step} · {item.agent} · {Math.round(item.confidence * 100)}% confidence
            </div>
            <div style={{ fontSize: '13px', color: 'var(--color-text)', lineHeight: '1.5' }}>
              {item.finding}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

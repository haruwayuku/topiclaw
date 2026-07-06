import type { DiagnosisStep } from '../../types'

const STATUS_ICONS: Record<string, string> = {
  pending: '○',
  in_progress: '◉',
  completed: '✓',
  failed: '✗',
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'var(--color-text-muted)',
  in_progress: 'var(--color-primary)',
  completed: 'var(--color-success)',
  failed: 'var(--color-danger)',
}

interface Props {
  steps: DiagnosisStep[]
}

export function PlanCard({ steps }: Props) {
  return (
    <div style={{
      padding: '16px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
    }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Diagnosis Plan</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {steps.map((step) => (
          <div key={step.id} style={{
            display: 'flex', alignItems: 'flex-start', gap: '10px',
            fontSize: '13px', lineHeight: '1.4',
          }}>
            <span style={{
              color: STATUS_COLORS[step.status],
              fontWeight: step.status === 'in_progress' ? 700 : 400,
              minWidth: '16px',
            }}>
              {STATUS_ICONS[step.status]}
            </span>
            <div>
              <span style={{ color: 'var(--color-text)' }}>{step.description}</span>
              <span style={{ marginLeft: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                via {step.agent}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

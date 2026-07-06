import type { DiagnosisReport as Report } from '../../types'

interface Props {
  report: Report
}

export function DiagnosisReport({ report }: Props) {
  return (
    <div style={{
      padding: '24px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      maxWidth: '800px',
    }}>
      <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
        Diagnostic Report
      </h2>

      <section style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
          SYMPTOM
        </h3>
        <p style={{ fontSize: '14px', lineHeight: '1.6' }}>{report.symptom}</p>
      </section>

      <section style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
          ROOT CAUSE
        </h3>
        <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
          <div>Module: <strong>{report.root_cause.module}</strong></div>
          <div>Topic: <code>{report.root_cause.topic}</code></div>
          <div>Confidence: {Math.round(report.root_cause.confidence * 100)}%</div>
          <div style={{ marginTop: '6px' }}>{report.root_cause.detail}</div>
        </div>
      </section>

      <section style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
          EVIDENCE ({report.evidence_chain.length} steps)
        </h3>
        {report.evidence_chain.map((e, i) => (
          <div key={i} style={{
            fontSize: '13px', padding: '6px 0',
            borderBottom: i < report.evidence_chain.length - 1 ? '1px solid var(--color-border)' : 'none',
          }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Step {e.step} ({e.agent}, {Math.round(e.confidence * 100)}%): </span>
            {e.finding}
          </div>
        ))}
      </section>

      {report.recommendation && (
        <section style={{
          padding: '12px',
          borderRadius: '6px',
          background: 'rgba(108, 140, 255, 0.1)',
          border: '1px solid var(--color-primary)',
        }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-primary)', marginBottom: '6px' }}>
            &#x1F4A1; RECOMMENDATION
          </h3>
          <p style={{ fontSize: '14px', lineHeight: '1.6' }}>{report.recommendation}</p>
        </section>
      )}
    </div>
  )
}

import { useDiagnosisStore } from '../../store/diagnosisStore'
import { PlanCard } from '../diagnosis/PlanCard'
import { EvidenceChain } from '../diagnosis/EvidenceChain'
import { RootCauseCard } from '../diagnosis/RootCauseCard'

export function MainArea() {
  const planSteps = useDiagnosisStore((s) => s.planSteps)
  const evidenceChain = useDiagnosisStore((s) => s.evidenceChain)
  const rootCause = useDiagnosisStore((s) => s.rootCause)

  if (!planSteps.length && !rootCause) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100%', color: 'var(--color-text-muted)', fontSize: '14px',
      }}>
        Start a diagnosis to see results here
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '800px' }}>
      {planSteps.length > 0 && <PlanCard steps={planSteps} />}
      {evidenceChain.length > 0 && <EvidenceChain items={evidenceChain} />}
      {rootCause && <RootCauseCard rootCause={rootCause} />}
    </div>
  )
}

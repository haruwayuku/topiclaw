import { type ReactNode } from 'react'

interface Props {
  left: ReactNode
  center: ReactNode
  right: ReactNode
}

export function ThreePanel({ left, center, right }: Props) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '320px 1fr 300px',
      height: 'calc(100vh - 57px)',
      overflow: 'hidden',
    }}>
      <div style={{ borderRight: '1px solid var(--color-border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {left}
      </div>
      <div style={{ overflow: 'auto', padding: '16px 24px' }}>
        {center}
      </div>
      <div style={{ borderLeft: '1px solid var(--color-border)', overflow: 'auto', padding: '16px' }}>
        {right}
      </div>
    </div>
  )
}

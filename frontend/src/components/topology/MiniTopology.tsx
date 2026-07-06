import { useState, useEffect } from 'react'
import { TopologyGraph } from './TopologyGraph'
import { api } from '../../api/client'
import type { TopologyGraph as TopologyGraphData } from '../../types'

export function MiniTopology() {
  const [data, setData] = useState<TopologyGraphData | null>(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    api.getFullTopology().then(setData).catch(console.error)
  }, [])

  return (
    <>
      <div style={{
        height: expanded ? '400px' : '200px',
        borderRadius: '6px',
        overflow: 'hidden',
        border: '1px solid var(--color-border)',
        background: 'var(--color-bg)',
        cursor: 'pointer',
      }}
        onClick={() => setExpanded(!expanded)}
      >
        <TopologyGraph data={data} />
      </div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textAlign: 'center', marginTop: '4px' }}>
        {expanded ? 'Click to collapse' : 'Click to expand'}
      </div>
    </>
  )
}

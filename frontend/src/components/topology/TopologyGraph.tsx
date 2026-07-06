import { useEffect, useRef } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import type { TopologyGraph as TopologyGraphData } from '../../types'

interface Props {
  data: TopologyGraphData | null
  highlightedTopics?: string[]
}

const NODE_COLORS: Record<string, string> = {
  module: '#6c8cff',
  topic: '#4ecdc4',
}

export function TopologyGraph({ data, highlightedTopics }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)

  useEffect(() => {
    if (!containerRef.current || !data) return

    if (cyRef.current) {
      cyRef.current.destroy()
    }

    const elements = [
      ...data.nodes.map((n) => ({
        data: {
          ...n.data,
          color: NODE_COLORS[n.data.type] || '#888',
        },
      })),
      ...data.edges.map((e, i) => ({
        data: {
          ...e.data,
          id: e.data.id || `edge-${i}`,
        },
      })),
    ]

    cyRef.current = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(color)',
            'label': 'data(label)',
            'font-size': '10px',
            'color': '#e1e4ed',
            'text-valign': 'bottom',
            'text-halign': 'center',
            'width': 'mapData(size, 1, 50, 20, 50)',
            'height': 'mapData(size, 1, 50, 20, 50)',
          },
        },
        {
          selector: 'node[type="module"]',
          style: { shape: 'rectangle', width: 60, height: 30 },
        },
        {
          selector: 'node[type="topic"]',
          style: { shape: 'ellipse', width: 24, height: 24 },
        },
        {
          selector: 'edge',
          style: {
            'width': 1.5,
            'line-color': '#2a2d3a',
            'target-arrow-color': '#2a2d3a',
            'target-arrow-shape': 'triangle',
            'arrow-scale': 0.8,
            'curve-style': 'bezier',
          },
        },
        {
          selector: 'edge[label="PUBLISHES"]',
          style: { 'line-style': 'solid' },
        },
        {
          selector: 'edge[label="SUBSCRIBES"]',
          style: { 'line-style': 'dashed' },
        },
      ],
      layout: {
        name: 'breadthfirst',
        directed: true,
        spacingFactor: 1.2,
      },
      minZoom: 0.3,
      maxZoom: 3,
    })

    return () => {
      cyRef.current?.destroy()
      cyRef.current = null
    }
  }, [data])

  // Highlight anomalous topics
  useEffect(() => {
    if (!cyRef.current || !highlightedTopics?.length) return
    highlightedTopics.forEach((topic) => {
      cyRef.current?.getElementById(topic).style('border-color', '#ff6b6b')
      cyRef.current?.getElementById(topic).style('border-width', '3px')
    })
  }, [highlightedTopics])

  if (!data) {
    return <div style={{ color: 'var(--color-text-muted)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>
      No topology data loaded
    </div>
  }

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: '300px' }} />
  )
}

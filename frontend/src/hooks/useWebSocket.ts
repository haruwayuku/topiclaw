import { useEffect, useRef, useCallback, useState } from 'react'
import { DiagnosisWS } from '../api/websocket'

export function useWebSocket(sessionId: string | null) {
  const wsRef = useRef<DiagnosisWS | null>(null)
  const [status, setStatus] = useState<'disconnected' | 'connected' | 'error'>('disconnected')

  useEffect(() => {
    if (!sessionId) return
    const ws = new DiagnosisWS(sessionId)
    wsRef.current = ws
    ws.onStatus(setStatus)
    ws.connect()
    return () => ws.disconnect()
  }, [sessionId])

  const send = useCallback((text: string, bagId?: string) => {
    wsRef.current?.send(text, bagId)
  }, [])

  const sendFeedback = useCallback((findingId: string, rating: 'thumbs_up' | 'thumbs_down') => {
    wsRef.current?.sendFeedback(findingId, rating)
  }, [])

  const abort = useCallback(() => {
    wsRef.current?.abort()
  }, [])

  // Returns subscription to all WS messages
  // Individual message routing handled in useDiagnosis hook
  return { wsRef, status, send, sendFeedback, abort }
}

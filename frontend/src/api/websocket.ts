import type { WSMessage } from '../types'

type MessageHandler = (msg: WSMessage) => void
type StatusHandler = (status: 'connected' | 'disconnected' | 'error') => void

export class DiagnosisWS {
  private ws: WebSocket | null = null
  private handlers: Set<MessageHandler> = new Set()
  private statusHandlers: Set<StatusHandler> = new Set()
  private sessionId: string

  constructor(sessionId: string) {
    this.sessionId = sessionId
  }

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}/ws/sessions/${this.sessionId}/diagnose`
    this.ws = new WebSocket(url)

    this.ws.onopen = () => {
      this.statusHandlers.forEach(h => h('connected'))
    }

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WSMessage
        this.handlers.forEach(h => h(msg))
      } catch {
        console.error('Failed to parse WS message:', event.data)
      }
    }

    this.ws.onclose = () => {
      this.statusHandlers.forEach(h => h('disconnected'))
    }

    this.ws.onerror = () => {
      this.statusHandlers.forEach(h => h('error'))
    }
  }

  send(text: string, bagId?: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'user_message',
        text,
        bag_id: bagId || 'default_bag',
      }))
    }
  }

  sendFeedback(findingId: string, rating: 'thumbs_up' | 'thumbs_down') {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'feedback',
        finding_id: findingId,
        rating,
      }))
    }
  }

  abort() {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'abort' }))
    }
  }

  onMessage(handler: MessageHandler) {
    this.handlers.add(handler)
    return () => { this.handlers.delete(handler) }
  }

  onStatus(handler: StatusHandler) {
    this.statusHandlers.add(handler)
    return () => { this.statusHandlers.delete(handler) }
  }

  disconnect() {
    this.ws?.close()
    this.ws = null
  }
}

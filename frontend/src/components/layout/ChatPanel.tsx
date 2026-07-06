import { MessageList } from '../chat/MessageList'
import { MessageInput } from '../chat/MessageInput'
import { useDiagnosisStore } from '../../store/diagnosisStore'

interface Props {
  onSend: (text: string) => void
  isDiagnosing: boolean
}

export function ChatPanel({ onSend, isDiagnosing }: Props) {
  const messages = useDiagnosisStore((s) => s.messages)

  return (
    <>
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid var(--color-border)',
        fontSize: '14px',
        fontWeight: 600,
        color: 'var(--color-text-muted)',
      }}>
        Diagnosis Chat
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <MessageList messages={messages} />
      </div>
      <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)' }}>
        <MessageInput onSend={onSend} disabled={isDiagnosing} />
      </div>
    </>
  )
}

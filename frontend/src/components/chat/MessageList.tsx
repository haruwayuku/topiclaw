import type { ChatMessage } from '../../types'
import { ThinkingCard } from './ThinkingCard'

interface Props {
  messages: ChatMessage[]
}

export function MessageList({ messages }: Props) {
  return (
    <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {messages.length === 0 && (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '13px', textAlign: 'center', marginTop: '40px' }}>
          Upload a bag file and describe the vehicle symptom to start diagnosis.
        </div>
      )}
      {messages.map((msg) => (
        <div key={msg.id} style={{
          alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
          maxWidth: '90%',
        }}>
          {msg.thinking && <ThinkingCard thinking={msg.thinking} />}
          <div style={{
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '13px',
            lineHeight: '1.5',
            background: msg.role === 'user'
              ? 'var(--color-primary)'
              : 'var(--color-surface)',
            color: msg.role === 'user' ? '#fff' : 'var(--color-text)',
            border: msg.role === 'agent' ? '1px solid var(--color-border)' : 'none',
          }}>
            {msg.content}
          </div>
        </div>
      ))}
    </div>
  )
}

import { useState, useRef, type ChangeEvent } from 'react'
import { api } from '../../api/client'
import { useDiagnosisStore } from '../../store/diagnosisStore'

interface Props {
  sessionId: string
}

export function BagUpload({ sessionId }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const bagName = useDiagnosisStore((s) => s.bagName)
  const setBag = useDiagnosisStore((s) => s.setBag)

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError(null)

    try {
      const result = await api.uploadBag(sessionId, file)
      setBag(result.bag_id, result.filename)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <input
        ref={fileRef}
        type="file"
        accept=".bag,.mcap,.db3"
        onChange={handleUpload}
        style={{ display: 'none' }}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        style={{
          padding: '10px 16px',
          borderRadius: '6px',
          border: '2px dashed var(--color-border)',
          background: 'none',
          color: 'var(--color-text)',
          fontSize: '13px',
          cursor: 'pointer',
          transition: 'border-color 0.2s',
        }}
      >
        {uploading ? 'Uploading...' : bagName ? `\u{1F4E6} ${bagName}` : '\u{1F4E4} Upload Bag File'}
      </button>
      {bagName && (
        <div style={{ fontSize: '12px', color: 'var(--color-success)' }}>
          {'✓'} Bag uploaded: {bagName}
        </div>
      )}
      {error && (
        <div style={{ fontSize: '12px', color: 'var(--color-danger)' }}>
          {'✗'} {error}
        </div>
      )}
    </div>
  )
}

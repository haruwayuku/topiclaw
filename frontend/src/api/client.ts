const BASE = '/api'

export interface SessionInfo {
  id: string
  status: string
  created_at: string
  bag_id?: string
  bag_name?: string
}

export const api = {
  async createSession(): Promise<SessionInfo> {
    const res = await fetch(`${BASE}/sessions`, { method: 'POST' })
    if (!res.ok) throw new Error(`Failed to create session: ${res.status}`)
    return res.json()
  },

  async getSession(id: string): Promise<SessionInfo> {
    const res = await fetch(`${BASE}/sessions/${id}`)
    if (!res.ok) throw new Error(`Session not found: ${res.status}`)
    return res.json()
  },

  async uploadBag(sessionId: string, file: File): Promise<{ bag_id: string; filename: string; size_bytes: number }> {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${BASE}/sessions/${sessionId}/upload`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    return res.json()
  },

  async seedData(): Promise<void> {
    await fetch(`${BASE}/admin/seed`, { method: 'POST' })
  },

  async getModules(): Promise<Array<{ name: string; version: string; repo_url: string; code_path: string }>> {
    const res = await fetch(`${BASE}/topology/modules`)
    if (!res.ok) throw new Error('Failed to fetch modules')
    return res.json()
  },

  async getModule(name: string): Promise<any> {
    const res = await fetch(`${BASE}/topology/modules/${encodeURIComponent(name)}`)
    if (!res.ok) throw new Error('Module not found')
    return res.json()
  },

  async getFullTopology(): Promise<any> {
    const res = await fetch(`${BASE}/topology/full`)
    if (!res.ok) throw new Error('Failed to fetch topology')
    return res.json()
  },

  async findPath(from: string, to: string): Promise<any> {
    const res = await fetch(`${BASE}/topology/path?from_module=${encodeURIComponent(from)}&to_module=${encodeURIComponent(to)}`)
    if (!res.ok) throw new Error('Path not found')
    return res.json()
  },
}

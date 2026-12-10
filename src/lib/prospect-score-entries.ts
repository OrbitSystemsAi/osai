export type ProspectScoreEntry = {
  id: string
  label: string
  tone: -1 | 0 | 1
}

const tones = new Set([-1, 0, 1])

export function parseProspectScoreEntries(value: unknown): ProspectScoreEntry[] | null {
  if (!Array.isArray(value) || value.length > 200) return null
  const entries: ProspectScoreEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') return null
    const record = item as Record<string, unknown>
    const id = typeof record.id === 'string' ? record.id.trim() : ''
    const label = typeof record.label === 'string' ? record.label.trim() : ''
    const tone = Number(record.tone)
    if (!id || id.length > 100 || !label || label.length > 500 || !tones.has(tone)) return null
    entries.push({ id, label, tone: tone as -1 | 0 | 1 })
  }
  return entries
}

export type ProspectScoreEntry = {
  id: string
  label: string
  tone: -1 | 0 | 1
  initiated?: 'client' | 'osai'
}

const tones = new Set([-1, 0, 1])

export function parseProspectScoreEntries(value: unknown, options: { includeInitiated?: boolean } = {}): ProspectScoreEntry[] | null {
  if (!Array.isArray(value) || value.length > 200) return null
  const entries: ProspectScoreEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') return null
    const record = item as Record<string, unknown>
    const id = typeof record.id === 'string' ? record.id.trim() : ''
    const label = typeof record.label === 'string' ? record.label.trim() : ''
    const tone = Number(record.tone)
    if (!id || id.length > 100 || !label || label.length > 500 || !tones.has(tone)) return null
    if (options.includeInitiated) {
      const initiated = record.initiated === 'client' ? 'client' : record.initiated === 'osai' || record.initiated === undefined ? 'osai' : null
      if (initiated === null) return null
      entries.push({ id, label, tone: tone as -1 | 0 | 1, initiated })
    } else {
      entries.push({ id, label, tone: tone as -1 | 0 | 1 })
    }
  }
  return entries
}

export function calculateProspectToneAverage(entryGroups: ProspectScoreEntry[][]): number {
  const entries = entryGroups.flat()
  return entries.length ? entries.reduce((total, entry) => total + entry.tone, 0) / entries.length : 0
}

export function calculateProspectWeight(input: {
  engagementEntries: ProspectScoreEntry[]
  ideaEntries: ProspectScoreEntry[]
  projectEntries: ProspectScoreEntry[]
}): number {
  const initiatedMultiplier = (entry: ProspectScoreEntry) => entry.initiated === 'client' ? 2 : 1
  const engagementWeight = input.engagementEntries.reduce((total, entry) => total + initiatedMultiplier(entry), 0)
  const ideaWeight = input.ideaEntries.reduce((total, entry) => total + (2 * initiatedMultiplier(entry)), 0)
  const projectWeight = input.projectEntries.length * 6
  return engagementWeight + ideaWeight + projectWeight + calculateProspectToneAverage([input.engagementEntries, input.ideaEntries, input.projectEntries])
}

import type { ProspectScoreEntry } from './prospect-score-entries'
import type { ProspectTeamFunction } from './prospect-team'

export type ProspectEngagementEntry = ProspectScoreEntry & { date: string }

export type ProspectOpportunityEntry = {
  id: string
  ideaDate: string
  idea: string
  initiated: 'client' | 'osai'
  tone: -1 | 0 | 1
  teamFunction: ProspectTeamFunction
  projectDate: string
  project: string
  projectTone: -1 | 0 | 1
  engagements: ProspectEngagementEntry[]
}

const tones = new Set([-1, 0, 1])
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const teamFunctions = new Set<ProspectTeamFunction>(['', 'internal_team', 'sales_affiliate', 'venture_partner', 'advisor', 'delivery_partner', 'other'])

export function parseProspectOpportunities(value: unknown): ProspectOpportunityEntry[] | null {
  if (!Array.isArray(value) || value.length > 200) return null
  const opportunities: ProspectOpportunityEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') return null
    const record = item as Record<string, unknown>
    const id = typeof record.id === 'string' ? record.id.trim() : ''
    const ideaDate = typeof record.ideaDate === 'string' ? record.ideaDate.trim() : ''
    const idea = typeof record.idea === 'string' ? record.idea.trim() : ''
    const initiated = record.initiated === 'client' ? 'client' : record.initiated === 'osai' || record.initiated === undefined ? 'osai' : null
    const tone = Number(record.tone)
    const project = typeof record.project === 'string' ? record.project.trim() : ''
    const projectDate = typeof record.projectDate === 'string' ? record.projectDate.trim() : ''
    const projectTone = Number(record.projectTone ?? 0)
    const teamFunction = record.teamFunction === undefined || record.teamFunction === null ? '' : typeof record.teamFunction === 'string' && teamFunctions.has(record.teamFunction as ProspectTeamFunction) ? record.teamFunction as ProspectTeamFunction : null
    if (!id || id.length > 100 || idea.length > 500 || project.length > 500 || initiated === null || teamFunction === null || !tones.has(tone) || !tones.has(projectTone) || (ideaDate && !datePattern.test(ideaDate)) || (projectDate && !datePattern.test(projectDate))) return null
    if (!Array.isArray(record.engagements) || record.engagements.length > 200) return null
    const engagements: ProspectEngagementEntry[] = []
    for (const engagementItem of record.engagements) {
      if (!engagementItem || typeof engagementItem !== 'object') return null
      const engagement = engagementItem as Record<string, unknown>
      const engagementId = typeof engagement.id === 'string' ? engagement.id.trim() : ''
      const label = typeof engagement.label === 'string' ? engagement.label.trim() : ''
      const engagementTone = Number(engagement.tone)
      const engagementInitiated = engagement.initiated === 'client' ? 'client' : engagement.initiated === 'osai' || engagement.initiated === undefined ? 'osai' : null
      const date = typeof engagement.date === 'string' ? engagement.date.trim() : ''
      if (!engagementId || engagementId.length > 100 || !label || label.length > 500 || !tones.has(engagementTone) || engagementInitiated === null || (date && !datePattern.test(date))) return null
      engagements.push({ id: engagementId, label, tone: engagementTone as -1 | 0 | 1, initiated: engagementInitiated, date })
    }
    if (idea || project || engagements.length) opportunities.push({ id, ideaDate, idea, initiated, tone: tone as -1 | 0 | 1, teamFunction, projectDate, project, projectTone: projectTone as -1 | 0 | 1, engagements })
  }
  return opportunities
}

export function opportunityToneAverage(opportunity: ProspectOpportunityEntry): number {
  const tones = [opportunity.tone, ...opportunity.engagements.map((entry) => entry.tone), ...(opportunity.project ? [opportunity.projectTone] : [])]
  return tones.length ? tones.reduce<number>((total, tone) => total + tone, 0) / tones.length : 0
}

export function opportunityWeight(opportunity: ProspectOpportunityEntry): number {
  const multiplier = (initiated?: 'client' | 'osai') => initiated === 'client' ? 2 : 1
  const engagementWeight = opportunity.engagements.reduce((total, entry) => total + multiplier(entry.initiated), 0)
  const ideaWeight = opportunity.idea ? 2 * multiplier(opportunity.initiated) : 0
  const projectWeight = opportunity.project ? 6 : 0
  return engagementWeight + ideaWeight + projectWeight + opportunityToneAverage(opportunity)
}

export function pipelineOpportunityLabel(opportunity: ProspectOpportunityEntry): string {
  return opportunity.project || opportunity.idea
}

export function legacyScoreEntries(opportunities: ProspectOpportunityEntry[]) {
  return {
    engagementEntries: opportunities.flatMap((opportunity) => opportunity.engagements.map((entry) => ({ id: entry.id, label: entry.label, tone: entry.tone, initiated: entry.initiated }))),
    ideaEntries: opportunities.filter((opportunity) => opportunity.idea).map((opportunity) => ({ id: opportunity.id, label: opportunity.idea, tone: opportunity.tone, initiated: opportunity.initiated })),
    projectEntries: opportunities.filter((opportunity) => opportunity.project).map((opportunity) => ({ id: `${opportunity.id}-project`, label: opportunity.project, tone: opportunity.projectTone })),
  }
}

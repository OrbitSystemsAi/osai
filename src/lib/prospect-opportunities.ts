import type { ProspectScoreEntry } from './prospect-score-entries'
import type { ProspectTeamFunction } from './prospect-team'

export type ProspectEngagementEntry = ProspectScoreEntry & { date: string }

export type ProspectPipelineStage = 'discovery' | 'qualification' | 'solution' | 'proposal' | 'negotiation' | 'closed'

export type ProspectOpportunityEntry = {
  id: string
  pipelineStage: ProspectPipelineStage
  ideaDate: string
  idea: string
  ideaDescription: string
  initiated: 'client' | 'osai'
  tone: -1 | 0 | 1
  teamFunction: ProspectTeamFunction
  projectDate: string
  completedDate: string
  project: string
  projectTone: -1 | 0 | 1
  investmentVisibility: 'private' | 'open'
  investorWatching: number
  investorCommitted: number
  investmentCommittedDollars: number
  investmentCommittedPercent: number
  engagements: ProspectEngagementEntry[]
}

const tones = new Set([-1, 0, 1])
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const teamFunctions = new Set<ProspectTeamFunction>(['', 'internal_team', 'sales_affiliate', 'venture_partner', 'advisor', 'delivery_partner', 'other'])
const pipelineStages = new Set<ProspectPipelineStage>(['discovery', 'qualification', 'solution', 'proposal', 'negotiation', 'closed'])

export function normalizeProspectPipelineStage(value: unknown): ProspectPipelineStage | null {
  return typeof value === 'string' && pipelineStages.has(value as ProspectPipelineStage) ? value as ProspectPipelineStage : null
}

export function parseProspectOpportunities(value: unknown): ProspectOpportunityEntry[] | null {
  if (!Array.isArray(value) || value.length > 200) return null
  const opportunities: ProspectOpportunityEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') return null
    const record = item as Record<string, unknown>
    const id = typeof record.id === 'string' ? record.id.trim() : ''
    const pipelineStage = record.pipelineStage === undefined ? 'discovery' : normalizeProspectPipelineStage(record.pipelineStage)
    const ideaDate = typeof record.ideaDate === 'string' ? record.ideaDate.trim() : ''
    const idea = typeof record.idea === 'string' ? record.idea.trim() : ''
    const ideaDescription = typeof record.ideaDescription === 'string' ? record.ideaDescription.trim() : ''
    const initiated = record.initiated === 'client' ? 'client' : record.initiated === 'osai' || record.initiated === undefined ? 'osai' : null
    const tone = Number(record.tone)
    const project = typeof record.project === 'string' ? record.project.trim() : ''
    const projectDate = typeof record.projectDate === 'string' ? record.projectDate.trim() : ''
    const completedDate = typeof record.completedDate === 'string' ? record.completedDate.trim() : ''
    const projectTone = Number(record.projectTone ?? 0)
    const investmentVisibility = record.investmentVisibility === 'open' ? 'open' : record.investmentVisibility === 'private' || record.investmentVisibility === undefined ? 'private' : null
    const investorWatching = Number(record.investorWatching ?? 0)
    const investorCommitted = Number(record.investorCommitted ?? 0)
    const investmentCommittedDollars = Number(record.investmentCommittedDollars ?? 0)
    const investmentCommittedPercent = Number(record.investmentCommittedPercent ?? 0)
    const teamFunction = record.teamFunction === undefined || record.teamFunction === null ? '' : typeof record.teamFunction === 'string' && teamFunctions.has(record.teamFunction as ProspectTeamFunction) ? record.teamFunction as ProspectTeamFunction : null
    if (!id || id.length > 100 || pipelineStage === null || idea.length > 500 || ideaDescription.length > 4000 || project.length > 500 || initiated === null || teamFunction === null || investmentVisibility === null || !tones.has(tone) || !tones.has(projectTone) || (ideaDate && !datePattern.test(ideaDate)) || (projectDate && !datePattern.test(projectDate)) || (completedDate && !datePattern.test(completedDate)) || !Number.isInteger(investorWatching) || investorWatching < 0 || !Number.isInteger(investorCommitted) || investorCommitted < 0 || !Number.isFinite(investmentCommittedDollars) || investmentCommittedDollars < 0 || !Number.isFinite(investmentCommittedPercent) || investmentCommittedPercent < 0 || investmentCommittedPercent > 100) return null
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
    if (idea || project || engagements.length) opportunities.push({ id, pipelineStage, ideaDate, idea, ideaDescription, initiated, tone: tone as -1 | 0 | 1, teamFunction, projectDate, completedDate, project, projectTone: projectTone as -1 | 0 | 1, investmentVisibility, investorWatching, investorCommitted, investmentCommittedDollars, investmentCommittedPercent, engagements })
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

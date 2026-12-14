import assert from 'node:assert/strict'
import test from 'node:test'

import { legacyScoreEntries, opportunityToneAverage, opportunityWeight, parseProspectOpportunities, pipelineOpportunityLabel } from '../src/lib/prospect-opportunities.ts'

const sample = [{
  id: 'idea-1', pipelineStage: 'qualification', ideaDate: '2026-12-01', idea: 'Automate intake', ideaDescription: 'Reduce manual intake work.', initiated: 'client', tone: 1, teamFunction: 'venture_partner',
  projectDate: '2026-12-10', completedDate: '', project: 'Intake Agent', projectTone: 0, investmentVisibility: 'private', investorWatching: 3, investorCommitted: 1, investmentCommittedDollars: 25000, investmentCommittedPercent: 10,
  engagements: [
    { id: 'engagement-1', label: 'Discovery call', date: '2026-12-11', initiated: 'client', tone: 1 },
    { id: 'engagement-2', label: 'Follow-up email', date: '2026-12-12', initiated: 'osai', tone: 0 },
  ],
}]

test('parses dated engagements nested under an idea and project', () => {
  const parsed = parseProspectOpportunities(sample)
  assert.ok(parsed)
  assert.equal(parsed[0].engagements[0].date, '2026-12-11')
  assert.equal(parsed[0].pipelineStage, 'qualification')
  assert.equal(parsed[0].ideaDate, '2026-12-01')
  assert.equal(parsed[0].projectDate, '2026-12-10')
  assert.equal(parsed[0].teamFunction, 'venture_partner')
  assert.equal(parsed[0].investorWatching, 3)
  assert.equal(parsed[0].investmentCommittedPercent, 10)
  assert.equal(parsed[0].project, 'Intake Agent')
})

test('scores each idea/project row independently', () => {
  const parsed = parseProspectOpportunities(sample)
  assert.ok(parsed)
  assert.equal(opportunityToneAverage(parsed[0]), 0.5)
  assert.equal(opportunityWeight(parsed[0]), 13.5)
})

test('uses a project as the pipeline label and otherwise falls back to its idea', () => {
  const parsed = parseProspectOpportunities(sample)
  assert.ok(parsed)
  assert.equal(pipelineOpportunityLabel(parsed[0]), 'Intake Agent')
  assert.equal(pipelineOpportunityLabel({ ...parsed[0], project: '' }), 'Automate intake')
})

test('derives legacy score arrays without engagement dates', () => {
  const parsed = parseProspectOpportunities(sample)
  assert.ok(parsed)
  const legacy = legacyScoreEntries(parsed)
  assert.deepEqual(legacy.engagementEntries[0], { id: 'engagement-1', label: 'Discovery call', initiated: 'client', tone: 1 })
  assert.equal(legacy.ideaEntries.length, 1)
  assert.equal(legacy.projectEntries.length, 1)
})

test('rejects malformed engagement dates', () => {
  const malformed = structuredClone(sample)
  malformed[0].engagements[0].date = '12/11/2026'
  assert.equal(parseProspectOpportunities(malformed), null)
})

test('rejects malformed idea and project dates', () => {
  const malformedIdea = structuredClone(sample)
  malformedIdea[0].ideaDate = '12/01/2026'
  assert.equal(parseProspectOpportunities(malformedIdea), null)
  const malformedProject = structuredClone(sample)
  malformedProject[0].projectDate = 'December 10'
  assert.equal(parseProspectOpportunities(malformedProject), null)
})

test('keeps legacy opportunities valid with empty relationship metadata', () => {
  const legacy = structuredClone(sample)
  delete legacy[0].ideaDate
  delete legacy[0].ideaDescription
  delete legacy[0].projectDate
  delete legacy[0].completedDate
  delete legacy[0].teamFunction
  delete legacy[0].investmentVisibility
  delete legacy[0].investorWatching
  delete legacy[0].investorCommitted
  delete legacy[0].investmentCommittedDollars
  delete legacy[0].investmentCommittedPercent
  delete legacy[0].pipelineStage
  const parsed = parseProspectOpportunities(legacy)
  assert.ok(parsed)
  assert.equal(parsed[0].ideaDate, '')
  assert.equal(parsed[0].projectDate, '')
  assert.equal(parsed[0].teamFunction, '')
  assert.equal(parsed[0].investmentVisibility, 'private')
  assert.equal(parsed[0].pipelineStage, 'discovery')
  assert.equal(parsed[0].investorWatching, 0)
})

test('rejects an invalid opportunity pipeline stage', () => {
  const malformed = structuredClone(sample)
  malformed[0].pipelineStage = 'contacted'
  assert.equal(parseProspectOpportunities(malformed), null)
})

test('rejects invalid internal investment indicators', () => {
  const invalidPercent = structuredClone(sample)
  invalidPercent[0].investmentCommittedPercent = 101
  assert.equal(parseProspectOpportunities(invalidPercent), null)
  const invalidWatching = structuredClone(sample)
  invalidWatching[0].investorWatching = -1
  assert.equal(parseProspectOpportunities(invalidWatching), null)
})

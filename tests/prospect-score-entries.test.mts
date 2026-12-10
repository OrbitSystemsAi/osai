import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateProspectWeight, parseProspectScoreEntries } from '../src/lib/prospect-score-entries.ts'

test('preserves valid initiators for engagement and idea entries', () => {
  assert.deepEqual(
    parseProspectScoreEntries([
      { id: 'client-entry', label: 'Client requested a follow-up', tone: 1, initiated: 'client' },
      { id: 'osai-entry', label: 'OSai proposed an idea', tone: 0, initiated: 'osai' },
    ], { includeInitiated: true }),
    [
      { id: 'client-entry', label: 'Client requested a follow-up', tone: 1, initiated: 'client' },
      { id: 'osai-entry', label: 'OSai proposed an idea', tone: 0, initiated: 'osai' },
    ],
  )
})

test('defaults legacy entries to OSai without overstating client interest', () => {
  assert.deepEqual(
    parseProspectScoreEntries([{ id: 'legacy-entry', label: 'Existing engagement', tone: 0 }], { includeInitiated: true }),
    [{ id: 'legacy-entry', label: 'Existing engagement', tone: 0, initiated: 'osai' }],
  )
})

test('rejects unsupported initiator values', () => {
  assert.equal(
    parseProspectScoreEntries([{ id: 'invalid-entry', label: 'Invalid source', tone: 0, initiated: 'partner' }], { includeInitiated: true }),
    null,
  )
})

test('omits initiator for project entries', () => {
  assert.deepEqual(
    parseProspectScoreEntries([{ id: 'project-entry', label: 'Project one', tone: 1, initiated: 'client' }]),
    [{ id: 'project-entry', label: 'Project one', tone: 1 }],
  )
})

test('weights Client-initiated activity above OSai and Projects above Ideas', () => {
  assert.equal(calculateProspectWeight({
    engagementEntries: [
      { id: 'e1', label: 'OSai engagement', tone: 0, initiated: 'osai' },
      { id: 'e2', label: 'Client engagement', tone: 0, initiated: 'client' },
    ],
    ideaEntries: [
      { id: 'i1', label: 'OSai idea', tone: 0, initiated: 'osai' },
      { id: 'i2', label: 'Client idea', tone: 0, initiated: 'client' },
    ],
    projectEntries: [{ id: 'p1', label: 'Project', tone: 1 }],
  }), 15.2)
})

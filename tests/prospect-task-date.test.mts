import assert from 'node:assert/strict'
import test from 'node:test'
import { formatProspectTaskDate, prospectTaskDateValue } from '../src/lib/prospect-task-date.ts'

test('normalizes date-only and timestamp task due dates', () => {
  assert.equal(prospectTaskDateValue('2026-12-10'), '2026-12-10')
  assert.equal(prospectTaskDateValue('2026-12-10T00:00:00.000Z'), '2026-12-10')
})

test('formats valid task dates without throwing', () => {
  assert.equal(formatProspectTaskDate('2026-12-10T00:00:00.000Z'), 'Dec 10, 2026')
  assert.equal(formatProspectTaskDate('invalid'), '—')
  assert.equal(formatProspectTaskDate(null), '—')
})

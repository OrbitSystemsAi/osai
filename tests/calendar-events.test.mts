import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCalendarEventInput } from '../src/lib/calendar-events.ts'

const valid = { eventType: 'meeting', title: 'Discovery call', eventDate: '2026-12-14', startTime: '10:00', endTime: '11:00', allDay: false, ownerAuthUserId: '', prospectId: '', projectId: '', opportunityId: '', stage: 'discovery', location: '', description: '', status: 'scheduled', reminderMinutes: 30 }

test('parses a valid calendar event', () => assert.equal(parseCalendarEventInput(valid)?.title, 'Discovery call'))
test('rejects invalid dates and reversed times', () => {
  assert.equal(parseCalendarEventInput({ ...valid, eventDate: 'tomorrow' }), null)
  assert.equal(parseCalendarEventInput({ ...valid, startTime: '11:00', endTime: '10:00' }), null)
})
test('clears times for an all-day event', () => {
  const result = parseCalendarEventInput({ ...valid, allDay: true })
  assert.equal(result?.startTime, '')
  assert.equal(result?.endTime, '')
})

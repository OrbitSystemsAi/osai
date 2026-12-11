export const calendarEventTypes = ['meeting', 'call', 'visit', 'follow_up', 'deadline', 'milestone', 'other'] as const
export const calendarEventStatuses = ['scheduled', 'completed', 'cancelled'] as const
export const calendarEventStages = ['discovery', 'qualification', 'solution', 'proposal', 'negotiation', 'closed'] as const

export type CalendarEventType = typeof calendarEventTypes[number]
export type CalendarEventStatus = typeof calendarEventStatuses[number]
export type CalendarEventStage = typeof calendarEventStages[number]

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type CalendarEventInput = {
  eventType: CalendarEventType
  title: string
  eventDate: string
  startTime: string
  endTime: string
  allDay: boolean
  ownerAuthUserId: string
  prospectId: string
  projectId: string
  opportunityId: string
  stage: CalendarEventStage
  location: string
  description: string
  status: CalendarEventStatus
  reminderMinutes: number | null
}

export function parseCalendarEventInput(value: unknown): CalendarEventInput | null {
  if (!value || typeof value !== 'object') return null
  const input = value as Record<string, unknown>
  const text = (key: string) => typeof input[key] === 'string' ? input[key].trim() : ''
  const eventType = text('eventType') as CalendarEventType
  const title = text('title')
  const eventDate = text('eventDate')
  const startTime = text('startTime')
  const endTime = text('endTime')
  const ownerAuthUserId = text('ownerAuthUserId')
  const prospectId = text('prospectId')
  const projectId = text('projectId')
  const opportunityId = text('opportunityId')
  const stage = text('stage') as CalendarEventStage
  const location = text('location')
  const description = text('description')
  const status = text('status') as CalendarEventStatus
  const allDay = input.allDay === true
  const reminderMinutes = input.reminderMinutes === null || input.reminderMinutes === '' || input.reminderMinutes === undefined ? null : Number(input.reminderMinutes)
  if (!calendarEventTypes.includes(eventType) || !calendarEventStatuses.includes(status) || !calendarEventStages.includes(stage)) return null
  if (!title || title.length > 240 || !DATE_PATTERN.test(eventDate) || location.length > 500 || description.length > 4000 || opportunityId.length > 100) return null
  if ((startTime && !TIME_PATTERN.test(startTime)) || (endTime && !TIME_PATTERN.test(endTime)) || (startTime && endTime && endTime < startTime)) return null
  if ([prospectId, projectId].some(id => id && !UUID_PATTERN.test(id))) return null
  if (reminderMinutes !== null && (!Number.isInteger(reminderMinutes) || reminderMinutes < 0 || reminderMinutes > 10080)) return null
  return { eventType, title, eventDate, startTime: allDay ? '' : startTime, endTime: allDay ? '' : endTime, allDay, ownerAuthUserId, prospectId, projectId, opportunityId, stage, location, description, status, reminderMinutes }
}

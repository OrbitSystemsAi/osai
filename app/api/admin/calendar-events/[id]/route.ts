import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'
import { parseCalendarEventInput } from '../../../../../src/lib/calendar-events'

export const runtime = 'nodejs'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(request)
    const { id } = await context.params
    const input = parseCalendarEventInput(await request.json())
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: 'EVENT_NOT_FOUND' }, { status: 404 })
    if (!input) return NextResponse.json({ error: 'Enter a valid calendar event.' }, { status: 400 })
    const sql = db()
    if (input.ownerAuthUserId && !(await sql`SELECT 1 FROM user_profiles WHERE auth_user_id = ${input.ownerAuthUserId}`).length) return NextResponse.json({ error: 'EVENT_OWNER_NOT_FOUND' }, { status: 404 })
    if (input.prospectId && !(await sql`SELECT 1 FROM prospects WHERE id = ${input.prospectId}::uuid`).length) return NextResponse.json({ error: 'EVENT_CONTACT_NOT_FOUND' }, { status: 404 })
    if (input.projectId && !(await sql`SELECT 1 FROM projects WHERE id = ${input.projectId}::uuid AND status <> 'archived'`).length) return NextResponse.json({ error: 'EVENT_PROJECT_NOT_FOUND' }, { status: 404 })
    const rows = await sql`
      UPDATE calendar_events SET event_type = ${input.eventType}, title = ${input.title}, event_date = ${input.eventDate}::date,
        start_time = ${input.startTime || null}::time, end_time = ${input.endTime || null}::time, all_day = ${input.allDay},
        owner_auth_user_id = ${input.ownerAuthUserId || null}, prospect_id = ${input.prospectId || null}::uuid,
        project_id = ${input.projectId || null}::uuid, opportunity_id = ${input.opportunityId}, stage = ${input.stage},
        location = ${input.location}, description = ${input.description}, status = ${input.status}, reminder_minutes = ${input.reminderMinutes},
        updated_by = ${actor.authUserId}, updated_at = now()
      WHERE id = ${id}::uuid RETURNING id
    `
    if (!rows.length) return NextResponse.json({ error: 'EVENT_NOT_FOUND' }, { status: 404 })
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id) VALUES (${actor.authUserId}, 'calendar_event.updated', 'calendar_event', ${id})`
    return NextResponse.json({ event: rows[0] })
  } catch (error) {
    const result = apiError(error, 'CALENDAR_EVENT_UPDATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

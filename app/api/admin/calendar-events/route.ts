import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'
import { parseCalendarEventInput } from '../../../../src/lib/calendar-events'

export const runtime = 'nodejs'

const selectEvents = (sql: ReturnType<typeof db>) => sql`
  SELECT event.id, event.event_type, event.title, to_char(event.event_date, 'YYYY-MM-DD') AS event_date,
    to_char(event.start_time, 'HH24:MI') AS start_time, to_char(event.end_time, 'HH24:MI') AS end_time, event.all_day,
    event.owner_auth_user_id, coalesce(owner.display_name, '') AS owner_name,
    event.prospect_id, coalesce(prospect.display_name, '') AS prospect_name,
    event.project_id, coalesce(project.name, '') AS project_name, event.opportunity_id,
    event.stage, event.location, event.description, event.status, event.reminder_minutes,
    event.created_at, event.updated_at
  FROM calendar_events event
  LEFT JOIN user_profiles owner ON owner.auth_user_id = event.owner_auth_user_id
  LEFT JOIN prospects prospect ON prospect.id = event.prospect_id
  LEFT JOIN projects project ON project.id = event.project_id
  ORDER BY event.event_date, event.start_time NULLS FIRST, event.created_at
`

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const sql = db()
    const [events, owners, projects] = await Promise.all([
      selectEvents(sql),
      sql`SELECT auth_user_id, display_name, email FROM user_profiles ORDER BY display_name, email`,
      sql`SELECT id, name FROM projects WHERE status <> 'archived' ORDER BY name`,
    ])
    return NextResponse.json({ events, owners, projects })
  } catch (error) {
    const result = apiError(error, 'CALENDAR_EVENTS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request)
    const input = parseCalendarEventInput(await request.json())
    if (!input) return NextResponse.json({ error: 'Enter a valid calendar event.' }, { status: 400 })
    const sql = db()
    if (input.ownerAuthUserId && !(await sql`SELECT 1 FROM user_profiles WHERE auth_user_id = ${input.ownerAuthUserId}`).length) return NextResponse.json({ error: 'EVENT_OWNER_NOT_FOUND' }, { status: 404 })
    if (input.prospectId && !(await sql`SELECT 1 FROM prospects WHERE id = ${input.prospectId}::uuid`).length) return NextResponse.json({ error: 'EVENT_CONTACT_NOT_FOUND' }, { status: 404 })
    if (input.projectId && !(await sql`SELECT 1 FROM projects WHERE id = ${input.projectId}::uuid AND status <> 'archived'`).length) return NextResponse.json({ error: 'EVENT_PROJECT_NOT_FOUND' }, { status: 404 })
    const rows = await sql`
      INSERT INTO calendar_events (event_type, title, event_date, start_time, end_time, all_day, owner_auth_user_id,
        prospect_id, project_id, opportunity_id, stage, location, description, status, reminder_minutes, created_by, updated_by)
      VALUES (${input.eventType}, ${input.title}, ${input.eventDate}::date, ${input.startTime || null}::time, ${input.endTime || null}::time,
        ${input.allDay}, ${input.ownerAuthUserId || null}, ${input.prospectId || null}::uuid, ${input.projectId || null}::uuid,
        ${input.opportunityId}, ${input.stage}, ${input.location}, ${input.description}, ${input.status}, ${input.reminderMinutes},
        ${actor.authUserId}, ${actor.authUserId}) RETURNING id
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id) VALUES (${actor.authUserId}, 'calendar_event.created', 'calendar_event', ${String(rows[0].id)})`
    return NextResponse.json({ events: await selectEvents(sql) }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'CALENDAR_EVENT_CREATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

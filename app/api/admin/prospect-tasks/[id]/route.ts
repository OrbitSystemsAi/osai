import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'

export const runtime = 'nodejs'

const statuses = ['not_started', 'in_progress', 'on_hold', 'cancelled', 'completed']
const priorities = ['high', 'medium', 'low']
const stages = ['discovery', 'qualification', 'solution', 'proposal', 'negotiation', 'closed']
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(request)
    const { id } = await context.params
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: 'TASK_NOT_FOUND' }, { status: 404 })
    const body = await request.json() as Record<string, string>
    const taskName = body.taskName?.trim() || ''
    const description = body.description?.trim() || ''
    const dueDate = body.dueDate?.trim() || ''
    const ownerAuthUserId = body.ownerAuthUserId?.trim() || ''
    const projectId = body.projectId?.trim() || ''
    if (!taskName || taskName.length > 240 || description.length > 4000 || (dueDate && !DATE_PATTERN.test(dueDate)) || (projectId && !UUID_PATTERN.test(projectId)) || !statuses.includes(body.status) || !priorities.includes(body.priority) || !stages.includes(body.stage)) return NextResponse.json({ error: 'INVALID_TASK' }, { status: 400 })
    const sql = db()
    if (ownerAuthUserId && !(await sql`SELECT 1 FROM user_profiles WHERE auth_user_id = ${ownerAuthUserId}`).length) return NextResponse.json({ error: 'TASK_OWNER_NOT_FOUND' }, { status: 404 })
    if (projectId && !(await sql`SELECT 1 FROM projects WHERE id = ${projectId}::uuid AND status <> 'archived'`).length) return NextResponse.json({ error: 'TASK_PROJECT_NOT_FOUND' }, { status: 404 })
    const rows = await sql`
      UPDATE prospect_tasks SET due_date = ${dueDate || null}::date, owner_auth_user_id = ${ownerAuthUserId || null},
        task_name = ${taskName}, description = ${description}, status = ${body.status}, priority = ${body.priority},
        stage = ${body.stage}, project_id = ${projectId || null}::uuid, updated_by = ${actor.authUserId}, updated_at = now()
      WHERE id = ${id}::uuid RETURNING id
    `
    if (!rows.length) return NextResponse.json({ error: 'TASK_NOT_FOUND' }, { status: 404 })
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id) VALUES (${actor.authUserId}, 'prospect_task.updated', 'prospect_task', ${id})`
    return NextResponse.json({ task: rows[0] })
  } catch (error) {
    const result = apiError(error, 'PROSPECT_TASK_UPDATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(request)
    const { id } = await context.params
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: 'TASK_NOT_FOUND' }, { status: 404 })
    const rows = await db()`
      WITH deleted AS (DELETE FROM prospect_tasks WHERE id = ${id}::uuid RETURNING id)
      INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id)
      SELECT ${actor.authUserId}, 'prospect_task.deleted', 'prospect_task', id::text FROM deleted
      RETURNING target_id
    `
    if (!rows.length) return NextResponse.json({ error: 'TASK_NOT_FOUND' }, { status: 404 })
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    const result = apiError(error, 'PROSPECT_TASK_DELETE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

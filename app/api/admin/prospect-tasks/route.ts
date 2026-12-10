import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'

export const runtime = 'nodejs'

const statuses = ['not_started', 'in_progress', 'on_hold', 'cancelled', 'completed']
const priorities = ['high', 'medium', 'low']
const stages = ['discovery', 'qualification', 'solution', 'proposal', 'negotiation', 'closed']
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const selectTasks = (sql: ReturnType<typeof db>) => sql`
  SELECT task.id, to_char(task.due_date, 'YYYY-MM-DD') AS due_date, task.owner_auth_user_id, coalesce(owner.display_name, '') AS owner_name,
    task.task_name, task.description, task.status, task.priority, task.stage,
    task.project_id, coalesce(project.name, '') AS project_name, task.created_at, task.updated_at
  FROM prospect_tasks task
  LEFT JOIN user_profiles owner ON owner.auth_user_id = task.owner_auth_user_id
  LEFT JOIN projects project ON project.id = task.project_id
  ORDER BY task.due_date NULLS LAST, task.created_at DESC
`

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const sql = db()
    const [tasks, owners, projects] = await Promise.all([
      selectTasks(sql),
      sql`SELECT auth_user_id, display_name, email FROM user_profiles ORDER BY display_name, email`,
      sql`SELECT id, name FROM projects WHERE status <> 'archived' ORDER BY name`,
    ])
    return NextResponse.json({ tasks, owners, projects })
  } catch (error) {
    const result = apiError(error, 'PROSPECT_TASKS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request)
    const body = await request.json() as Record<string, string>
    const taskName = body.taskName?.trim() || ''
    const description = body.description?.trim() || ''
    const dueDate = body.dueDate?.trim() || ''
    const ownerAuthUserId = body.ownerAuthUserId?.trim() || ''
    const projectId = body.projectId?.trim() || ''
    if (!taskName || taskName.length > 240 || description.length > 4000 || (dueDate && !DATE_PATTERN.test(dueDate)) || (projectId && !UUID_PATTERN.test(projectId)) || !statuses.includes(body.status) || !priorities.includes(body.priority) || !stages.includes(body.stage)) {
      return NextResponse.json({ error: 'Enter a valid task and select valid task values.' }, { status: 400 })
    }
    const sql = db()
    if (ownerAuthUserId && !(await sql`SELECT 1 FROM user_profiles WHERE auth_user_id = ${ownerAuthUserId}`).length) return NextResponse.json({ error: 'TASK_OWNER_NOT_FOUND' }, { status: 404 })
    if (projectId && !(await sql`SELECT 1 FROM projects WHERE id = ${projectId}::uuid AND status <> 'archived'`).length) return NextResponse.json({ error: 'TASK_PROJECT_NOT_FOUND' }, { status: 404 })
    const rows = await sql`
      INSERT INTO prospect_tasks (due_date, owner_auth_user_id, task_name, description, status, priority, stage, project_id, created_by, updated_by)
      VALUES (${dueDate || null}::date, ${ownerAuthUserId || null}, ${taskName}, ${description}, ${body.status}, ${body.priority}, ${body.stage}, ${projectId || null}::uuid, ${actor.authUserId}, ${actor.authUserId})
      RETURNING id
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id) VALUES (${actor.authUserId}, 'prospect_task.created', 'prospect_task', ${String(rows[0].id)})`
    return NextResponse.json({ tasks: await selectTasks(sql) }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'PROSPECT_TASK_CREATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

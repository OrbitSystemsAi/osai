import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../src/server/authorization'
import { db } from '../../../src/server/database'

export const runtime = 'nodejs'

const ACTIVE_ACCESS = ['project_agreement_signed', 'project_access_approved']
const PENDING_ACCESS = ['project_access_requested', 'project_review_pending', 'project_information_required', 'project_agreement_pending']

export async function GET(request: Request) {
  try {
    const profile = await requireProfile(request)
    const sql = db()
    const rows = profile.role === 'admin'
      ? await sql`
          SELECT project.id, project.slug, project.name, project.description, project.image_url,
            project.user_goal, project.cost_budget, project.cost_actual, project.adoption_rate,
            project.forecast_penetration, project.billable_hours, project.milestones, project.tasks,
            'project_access_approved'::text AS membership_status,
            count(members.auth_user_id) FILTER (WHERE members.status IN ('project_agreement_signed', 'project_access_approved'))::int AS user_actual
          FROM projects project
          LEFT JOIN project_memberships members ON members.project_id = project.id
          WHERE project.status <> 'archived'
          GROUP BY project.id
          ORDER BY project.updated_at DESC`
      : await sql`
          SELECT project.id, project.slug, project.name, project.description, project.image_url,
            project.user_goal, project.cost_budget, project.cost_actual, project.adoption_rate,
            project.forecast_penetration, project.billable_hours, project.milestones, project.tasks,
            membership.status AS membership_status,
            count(members.auth_user_id) FILTER (WHERE members.status IN ('project_agreement_signed', 'project_access_approved'))::int AS user_actual
          FROM projects project
          LEFT JOIN project_memberships membership
            ON membership.project_id = project.id AND membership.auth_user_id = ${profile.authUserId}
          LEFT JOIN project_memberships members ON members.project_id = project.id
          WHERE project.status <> 'archived'
          GROUP BY project.id, membership.status
          ORDER BY project.updated_at DESC`

    const projects = rows.map(project => ({
      id: project.id,
      slug: project.slug,
      name: project.name,
      description: project.description,
      image_url: project.image_url,
      user_goal: Number(project.user_goal),
      user_actual: Number(project.user_actual),
      cost_budget: Number(project.cost_budget),
      cost_actual: Number(project.cost_actual),
      adoption_rate: Number(project.adoption_rate),
      forecast_penetration: Number(project.forecast_penetration),
      billable_hours: Number(project.billable_hours),
      milestones: project.milestones,
      tasks: project.tasks,
      membership_status: project.membership_status,
    }))
    const preview = (project: (typeof projects)[number]) => ({
      id: project.id,
      slug: project.slug,
      name: project.name,
      description: project.description,
      image_url: project.image_url,
      membership_status: project.membership_status,
    })
    return NextResponse.json({
      currentProjects: projects.filter(project => ACTIVE_ACCESS.includes(String(project.membership_status || ''))),
      availableProjects: projects
        .filter(project => !ACTIVE_ACCESS.includes(String(project.membership_status || '')) && !PENDING_ACCESS.includes(String(project.membership_status || '')))
        .map(preview),
      pendingProjects: projects
        .filter(project => PENDING_ACCESS.includes(String(project.membership_status || '')))
        .map(preview),
      generatedAt: new Date().toISOString(),
    })
  } catch (error) {
    const result = apiError(error, 'DASHBOARD_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

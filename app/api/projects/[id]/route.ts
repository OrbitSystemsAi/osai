import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'

export const runtime = 'nodejs'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const ACTIVE_ACCESS = new Set(['project_agreement_signed', 'project_access_approved'])

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireProfile(request)
    const { id } = await context.params
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: 'PROJECT_NOT_FOUND' }, { status: 404 })

    const rows = await db()`
      SELECT project.id, project.milestones, project.problem_content, project.solution_content,
        project.competition_content, project.market_content, project.business_model_content,
        membership.status AS membership_status
      FROM projects project
      LEFT JOIN project_memberships membership
        ON membership.project_id = project.id
        AND membership.auth_user_id = ${profile.authUserId}
      WHERE project.id = ${id}::uuid AND project.status <> 'archived'`
    if (!rows.length) return NextResponse.json({ error: 'PROJECT_NOT_FOUND' }, { status: 404 })

    const project = rows[0]
    const membershipStatus = project.membership_status ? String(project.membership_status) : ''
    if (profile.role !== 'admin' && !ACTIVE_ACCESS.has(membershipStatus)) {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }

    return NextResponse.json({
      project: {
        id: project.id,
        milestones: project.milestones,
        problem_content: project.problem_content,
        solution_content: project.solution_content,
        competition_content: project.competition_content,
        market_content: project.market_content,
        business_model_content: project.business_model_content,
      },
    })
  } catch (error) {
    const result = apiError(error, 'PROJECT_DETAIL_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

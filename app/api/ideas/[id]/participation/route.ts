import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'
import { isVentureTeamRole } from '../../../../../src/lib/venture-team'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(request: Request, context: RouteContext<'/api/ideas/[id]/participation'>) {
  try {
    const actor = await requireProfile(request)
    if (actor.role === 'client') return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const { id } = await context.params
    const body = await request.json() as Record<string, unknown>
    const role = String(body.requestedRole || 'venture_partner')
    const offer = String(body.offer || '').trim().slice(0, 5000)
    if (!UUID.test(id) || !isVentureTeamRole(role) || !offer) return NextResponse.json({ error: 'INVALID_PARTICIPATION_REQUEST' }, { status: 400 })
    const sql = db()
    const ideas = await sql`SELECT * FROM member_ideas WHERE id = ${id}::uuid`
    const idea = ideas[0]
    if (!idea || idea.visibility !== 'public' || idea.partnership_status !== 'open') return NextResponse.json({ error: 'PARTICIPATION_NOT_OPEN' }, { status: 409 })
    if (idea.owner_auth_user_id === actor.authUserId) return NextResponse.json({ error: 'OWNER_ALREADY_PARTICIPATES' }, { status: 409 })
    const rows = await sql`
      INSERT INTO member_idea_participation_requests (idea_id, requester_auth_user_id, requested_role, offer, experience, availability, ownership_expectation)
      VALUES (${id}::uuid, ${actor.authUserId}, ${role}, ${offer}, ${String(body.experience || '').trim().slice(0, 5000)}, ${String(body.availability || '').trim().slice(0, 1000)}, ${String(body.ownershipExpectation || '').trim().slice(0, 2000)})
      ON CONFLICT (idea_id, requester_auth_user_id) DO UPDATE SET requested_role = EXCLUDED.requested_role, offer = EXCLUDED.offer,
        experience = EXCLUDED.experience, availability = EXCLUDED.availability, ownership_expectation = EXCLUDED.ownership_expectation,
        status = 'pending_owner', owner_note = '', owner_decided_at = null, admin_note = '', admin_decided_by = null, admin_decided_at = null, updated_at = now()
      RETURNING id, status
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id)
      VALUES (${actor.authUserId}, 'member_idea.participation_requested', 'member_idea', ${id})`
    return NextResponse.json({ request: rows[0] }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'PARTICIPATION_REQUEST_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function PATCH(request: Request, context: RouteContext<'/api/ideas/[id]/participation'>) {
  try {
    const actor = await requireProfile(request)
    const { id } = await context.params
    const body = await request.json() as Record<string, unknown>
    const requestId = String(body.requestId || '')
    const decision = body.decision === 'advance' || body.decision === 'approve' || body.decision === 'decline' ? body.decision : ''
    if (!UUID.test(id) || !UUID.test(requestId) || !decision) return NextResponse.json({ error: 'INVALID_DECISION' }, { status: 400 })
    const sql = db()
    const ideas = await sql`SELECT * FROM member_ideas WHERE id = ${id}::uuid`
    const idea = ideas[0]
    if (!idea) return NextResponse.json({ error: 'IDEA_NOT_FOUND' }, { status: 404 })
    const requests = await sql`SELECT * FROM member_idea_participation_requests WHERE id = ${requestId}::uuid AND idea_id = ${id}::uuid`
    const participation = requests[0]
    if (!participation) return NextResponse.json({ error: 'REQUEST_NOT_FOUND' }, { status: 404 })
    if (actor.role !== 'admin' && idea.owner_auth_user_id !== actor.authUserId) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    if (actor.role !== 'admin') {
      const status = decision === 'decline' ? 'declined' : 'pending_admin'
      await sql`UPDATE member_idea_participation_requests SET status = ${status}, owner_note = ${String(body.note || '').trim().slice(0, 4000)}, owner_decided_at = now(), updated_at = now() WHERE id = ${requestId}::uuid`
      return NextResponse.json({ status })
    }
    const status = decision === 'approve' ? 'approved' : 'declined'
    await sql`UPDATE member_idea_participation_requests SET status = ${status}, admin_note = ${String(body.note || '').trim().slice(0, 4000)}, admin_decided_by = ${actor.authUserId}, admin_decided_at = now(), updated_at = now() WHERE id = ${requestId}::uuid`
    if (status === 'approved') await sql`
      INSERT INTO venture_team_members (team_id, auth_user_id, team_role, hierarchy_rank, decision_authority, participation_scope, proposed_ip_treatment)
      SELECT team.id, ${participation.requester_auth_user_id}, ${participation.requested_role}, 50, 'consult', ${participation.offer}, 'to_be_determined'
      FROM venture_teams team WHERE team.member_idea_id = ${id}::uuid
      ON CONFLICT (team_id, auth_user_id) WHERE auth_user_id IS NOT NULL DO UPDATE SET team_role = EXCLUDED.team_role, participation_scope = EXCLUDED.participation_scope, updated_at = now()
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, ${`member_idea.participation_${status}`}, 'member_idea_participation', ${requestId}, ${JSON.stringify({ ideaId: id })}::jsonb)`
    return NextResponse.json({ status })
  } catch (error) {
    const result = apiError(error, 'PARTICIPATION_DECISION_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

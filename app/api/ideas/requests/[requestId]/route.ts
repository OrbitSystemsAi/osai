import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'
import { approveMemberIdeaChange } from '../../../../../src/server/member-idea-governance'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function PATCH(request: Request, context: RouteContext<'/api/ideas/requests/[requestId]'>) {
  try {
    const actor = await requireAdmin(request)
    const { requestId } = await context.params
    const body = await request.json() as Record<string, unknown>
    const decision = body.decision === 'approved' || body.decision === 'declined' ? body.decision : ''
    if (!UUID.test(requestId) || !decision) return NextResponse.json({ error: 'INVALID_DECISION' }, { status: 400 })
    const sql = db()
    const rows = await sql`SELECT * FROM member_idea_requests WHERE id = ${requestId}::uuid AND status = 'pending'`
    const governance = rows[0]
    if (!governance) return NextResponse.json({ error: 'REQUEST_NOT_FOUND' }, { status: 404 })
    if (decision === 'approved') {
      await approveMemberIdeaChange(sql, String(governance.idea_id), String(governance.request_type), actor.authUserId)
    } else {
      if (governance.request_type === 'public_visibility') await sql`UPDATE member_ideas SET visibility = 'public_declined', updated_by = ${actor.authUserId}, updated_at = now() WHERE id = ${governance.idea_id}`
      if (governance.request_type === 'private_visibility') await sql`UPDATE member_ideas SET visibility = 'public', updated_by = ${actor.authUserId}, updated_at = now() WHERE id = ${governance.idea_id}`
      if (governance.request_type === 'investment_readiness') await sql`UPDATE member_ideas SET investment_readiness = 'declined', updated_by = ${actor.authUserId}, updated_at = now() WHERE id = ${governance.idea_id}`
    }
    await sql`UPDATE member_idea_requests SET status = ${decision}, decided_by = ${actor.authUserId}, decision_note = ${String(body.note || '').trim().slice(0, 4000)}, decided_at = now(), updated_at = now() WHERE id = ${requestId}::uuid`
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, ${`member_idea.request_${decision}`}, 'member_idea_request', ${requestId}, ${JSON.stringify({ ideaId: governance.idea_id, requestType: governance.request_type })}::jsonb)`
    return NextResponse.json({ status: decision })
  } catch (error) {
    const result = apiError(error, 'IDEA_DECISION_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

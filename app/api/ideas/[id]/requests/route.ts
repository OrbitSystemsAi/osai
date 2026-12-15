import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'
import { ideaRequestTypes } from '../../../../../src/lib/member-ideas'
import { approveMemberIdeaChange } from '../../../../../src/server/member-idea-governance'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(request: Request, context: RouteContext<'/api/ideas/[id]/requests'>) {
  try {
    const actor = await requireProfile(request)
    if (actor.role === 'client') return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const { id } = await context.params
    const body = await request.json() as Record<string, unknown>
    const requestType = String(body.requestType || '')
    if (!UUID.test(id) || !ideaRequestTypes.includes(requestType as (typeof ideaRequestTypes)[number])) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
    const sql = db()
    const ideas = await sql`SELECT * FROM member_ideas WHERE id = ${id}::uuid`
    const idea = ideas[0]
    if (!idea) return NextResponse.json({ error: 'IDEA_NOT_FOUND' }, { status: 404 })
    if (actor.role !== 'admin' && idea.owner_auth_user_id !== actor.authUserId) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    if (actor.role === 'admin') {
      await approveMemberIdeaChange(sql, id, requestType, actor.authUserId)
      await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
        VALUES (${actor.authUserId}, 'member_idea.change_approved_directly', 'member_idea', ${id}, ${JSON.stringify({ requestType })}::jsonb)`
      return NextResponse.json({ status: 'approved' })
    }
    const rows = await sql`
      INSERT INTO member_idea_requests (idea_id, request_type, requested_by, request_note)
      VALUES (${id}::uuid, ${requestType}, ${actor.authUserId}, ${String(body.note || '').trim().slice(0, 4000)})
      ON CONFLICT (idea_id, request_type) WHERE status = 'pending' DO UPDATE SET request_note = EXCLUDED.request_note, updated_at = now()
      RETURNING id, status
    `
    if (requestType === 'public_visibility') await sql`UPDATE member_ideas SET visibility = 'public_requested', updated_by = ${actor.authUserId}, updated_at = now() WHERE id = ${id}::uuid`
    if (requestType === 'private_visibility') await sql`UPDATE member_ideas SET visibility = 'private_requested', updated_by = ${actor.authUserId}, updated_at = now() WHERE id = ${id}::uuid`
    if (requestType === 'investment_readiness') await sql`UPDATE member_ideas SET investment_readiness = 'review_requested', updated_by = ${actor.authUserId}, updated_at = now() WHERE id = ${id}::uuid`
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, 'member_idea.change_requested', 'member_idea', ${id}, ${JSON.stringify({ requestType })}::jsonb)`
    return NextResponse.json({ request: rows[0] }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'IDEA_REQUEST_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}


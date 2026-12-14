import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const investorTypes = ['crowdfunding', 'accredited', 'vc', 'unsure']

export async function POST(request: Request, context: RouteContext<'/api/ideas/[id]/interest'>) {
  try {
    const actor = await requireProfile(request)
    if (actor.role === 'client') return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const { id } = await context.params
    const body = await request.json() as Record<string, unknown>
    const investorType = String(body.investorType || '')
    if (!UUID.test(id) || !investorTypes.includes(investorType) || body.acknowledged !== true) return NextResponse.json({ error: 'INVALID_INTEREST' }, { status: 400 })
    const sql = db()
    const ideas = await sql`SELECT * FROM member_ideas WHERE id = ${id}::uuid`
    const idea = ideas[0]
    if (!idea || idea.visibility !== 'public' || idea.investment_readiness !== 'ready' || !idea.accepts_nonbinding_interest) return NextResponse.json({ error: 'INTEREST_NOT_OPEN' }, { status: 409 })
    if (idea.owner_auth_user_id === actor.authUserId) return NextResponse.json({ error: 'OWNER_CANNOT_EXPRESS_INTEREST' }, { status: 409 })
    const rows = await sql`
      INSERT INTO member_idea_interest_expressions (idea_id, requester_auth_user_id, investor_type, amount_range, timeframe, questions)
      VALUES (${id}::uuid, ${actor.authUserId}, ${investorType}, ${String(body.amountRange || '').trim().slice(0, 200)}, ${String(body.timeframe || '').trim().slice(0, 500)}, ${String(body.questions || '').trim().slice(0, 4000)})
      ON CONFLICT (idea_id, requester_auth_user_id) DO UPDATE SET investor_type = EXCLUDED.investor_type, amount_range = EXCLUDED.amount_range,
        timeframe = EXCLUDED.timeframe, questions = EXCLUDED.questions, status = 'active', updated_at = now()
      RETURNING id, status
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, 'member_idea.nonbinding_interest_recorded', 'member_idea', ${id}, ${JSON.stringify({ investorType, acknowledgementVersion: 'nonbinding-v1' })}::jsonb)`
    return NextResponse.json({ interest: rows[0], nonbinding: true }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'INTEREST_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

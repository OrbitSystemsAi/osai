import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../../src/server/authorization'
import { db } from '../../../../../src/server/database'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function PATCH(request: Request, context: RouteContext<'/api/ideas/[id]/watch'>) {
  try {
    const actor = await requireProfile(request)
    if (actor.role === 'client') return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const { id } = await context.params
    const body = await request.json() as Record<string, unknown>
    if (!UUID.test(id) || typeof body.watching !== 'boolean') return NextResponse.json({ error: 'INVALID_WATCH_STATE' }, { status: 400 })
    const sql = db()
    const ideas = await sql`
      SELECT idea.id FROM member_ideas idea
      WHERE idea.id = ${id}::uuid AND (
        ${actor.role === 'admin'} OR idea.owner_auth_user_id = ${actor.authUserId} OR idea.visibility = 'public'
        OR EXISTS (SELECT 1 FROM venture_teams team JOIN venture_team_members member ON member.team_id = team.id
          WHERE team.member_idea_id = idea.id AND member.auth_user_id = ${actor.authUserId})
      )
    `
    if (!ideas.length) return NextResponse.json({ error: 'IDEA_NOT_FOUND' }, { status: 404 })
    if (body.watching) {
      await sql`INSERT INTO member_idea_watches (idea_id, auth_user_id) VALUES (${id}::uuid, ${actor.authUserId}) ON CONFLICT DO NOTHING`
    } else {
      await sql`DELETE FROM member_idea_watches WHERE idea_id = ${id}::uuid AND auth_user_id = ${actor.authUserId}`
    }
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id)
      VALUES (${actor.authUserId}, ${body.watching ? 'member_idea.watched' : 'member_idea.unwatched'}, 'member_idea', ${id})`
    return NextResponse.json({ watching: body.watching })
  } catch (error) {
    const result = apiError(error, 'IDEA_WATCH_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

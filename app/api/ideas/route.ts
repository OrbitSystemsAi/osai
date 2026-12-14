import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../src/server/authorization'
import { db } from '../../../src/server/database'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    const profile = await requireProfile(request)
    const sql = db()
    const ideas = await sql`
      SELECT idea.id, idea.owner_auth_user_id, owner.display_name AS owner_name,
        idea.title, idea.brief, idea.description, idea.lifecycle_stage, idea.project_id,
        project.name AS project_name, idea.visibility, idea.partnership_status,
        idea.investment_readiness, idea.investment_path, idea.accepts_nonbinding_interest,
        idea.created_at, idea.updated_at,
        (${profile.role === 'admin'} OR idea.owner_auth_user_id = ${profile.authUserId} OR EXISTS (
          SELECT 1 FROM venture_teams owner_team JOIN venture_team_members owner_member ON owner_member.team_id = owner_team.id
          WHERE owner_team.member_idea_id = idea.id AND owner_member.auth_user_id = ${profile.authUserId} AND owner_member.team_role = 'primary_owner'
        )) AS can_edit,
        (idea.owner_auth_user_id = ${profile.authUserId} OR EXISTS (
          SELECT 1 FROM venture_teams owner_team JOIN venture_team_members owner_member ON owner_member.team_id = owner_team.id
          WHERE owner_team.member_idea_id = idea.id AND owner_member.auth_user_id = ${profile.authUserId} AND owner_member.team_role = 'primary_owner'
        )) AS is_owner,
        EXISTS (SELECT 1 FROM venture_teams relationship_team
          JOIN venture_team_members relationship_member ON relationship_member.team_id = relationship_team.id
          WHERE relationship_team.member_idea_id = idea.id AND relationship_member.auth_user_id = ${profile.authUserId}
            AND relationship_member.team_role <> 'primary_owner' AND idea.owner_auth_user_id <> ${profile.authUserId}) AS is_partner,
        EXISTS (SELECT 1 FROM member_idea_interest_expressions relationship_interest
          WHERE relationship_interest.idea_id = idea.id AND relationship_interest.requester_auth_user_id = ${profile.authUserId}
            AND relationship_interest.status = 'active') AS is_investor,
        EXISTS (SELECT 1 FROM member_idea_watches relationship_watch
          WHERE relationship_watch.idea_id = idea.id AND relationship_watch.auth_user_id = ${profile.authUserId}) AS is_watching,
        coalesce((SELECT count(*)::int FROM venture_team_members member
          JOIN venture_teams team ON team.id = member.team_id
          WHERE team.member_idea_id = idea.id), 0) AS team_members,
        coalesce((SELECT count(*)::int FROM member_idea_requests request
          WHERE request.idea_id = idea.id AND request.status = 'pending'), 0) AS pending_requests
      FROM member_ideas idea
      JOIN user_profiles owner ON owner.auth_user_id = idea.owner_auth_user_id
      LEFT JOIN projects project ON project.id = idea.project_id
      WHERE ${profile.role === 'admin'}
        OR idea.owner_auth_user_id = ${profile.authUserId}
        OR idea.visibility = 'public'
        OR EXISTS (
          SELECT 1 FROM venture_teams team
          JOIN venture_team_members member ON member.team_id = team.id
          WHERE team.member_idea_id = idea.id AND member.auth_user_id = ${profile.authUserId}
        )
      ORDER BY idea.updated_at DESC
    `
    const requests = profile.role === 'admin' ? await sql`
      SELECT request.*, idea.title AS idea_title, requester.display_name AS requester_name
      FROM member_idea_requests request
      JOIN member_ideas idea ON idea.id = request.idea_id
      JOIN user_profiles requester ON requester.auth_user_id = request.requested_by
      WHERE request.status = 'pending' ORDER BY request.created_at
    ` : []
    return NextResponse.json({ ideas, requests })
  } catch (error) {
    const result = apiError(error, 'IDEAS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireProfile(request)
    if (actor.role === 'client') return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const body = await request.json() as Record<string, unknown>
    const title = String(body.title || '').trim().slice(0, 160)
    const brief = String(body.brief || '').trim().slice(0, 600)
    if (!title) return NextResponse.json({ error: 'IDEA_TITLE_REQUIRED' }, { status: 400 })
    const sql = db()
    const rows = await sql`
      WITH created_idea AS (
        INSERT INTO member_ideas (owner_auth_user_id, title, brief, created_by, updated_by)
        VALUES (${actor.authUserId}, ${title}, ${brief}, ${actor.authUserId}, ${actor.authUserId})
        RETURNING *
      ), created_team AS (
        INSERT INTO venture_teams (source_type, member_idea_id, title, created_by, updated_by)
        SELECT 'member_idea', id, title, ${actor.authUserId}, ${actor.authUserId} FROM created_idea
        RETURNING id
      ), created_owner AS (
        INSERT INTO venture_team_members (team_id, auth_user_id, team_role, hierarchy_rank, decision_authority, participation_scope, proposed_ip_treatment)
        SELECT id, ${actor.authUserId}, 'primary_owner', 1, 'final_approval', 'Idea owner', 'to_be_determined' FROM created_team
      ) SELECT * FROM created_idea
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, 'member_idea.created', 'member_idea', ${String(rows[0].id)}, ${JSON.stringify({ title })}::jsonb)`
    return NextResponse.json({ idea: rows[0] }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'IDEA_CREATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

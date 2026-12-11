import { NextResponse } from 'next/server'
import { apiError, requireAdmin, requireProfile } from '../../../src/server/authorization'
import { db } from '../../../src/server/database'
import { isTeamDecisionAuthority, isTeamIpTreatment, isVentureTeamRole } from '../../../src/lib/venture-team'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
type TeamMemberInput = { prospectId?: string; authUserId?: string; teamRole?: string; hierarchyRank?: number; decisionAuthority?: string; participationScope?: string; proposedOwnershipPercentage?: number | null; proposedIpTreatment?: string }

function parseMembers(value: unknown) {
  if (!Array.isArray(value) || value.length > 100) return null
  const seen = new Set<string>()
  const members = value.map((item): TeamMemberInput | null => {
    if (!item || typeof item !== 'object') return null
    const member = item as TeamMemberInput
    const prospectId = typeof member.prospectId === 'string' && UUID.test(member.prospectId) ? member.prospectId : ''
    const authUserId = typeof member.authUserId === 'string' ? member.authUserId.trim() : ''
    if ((prospectId ? 1 : 0) + (authUserId ? 1 : 0) !== 1 || !isVentureTeamRole(member.teamRole) || !isTeamDecisionAuthority(member.decisionAuthority) || !isTeamIpTreatment(member.proposedIpTreatment)) return null
    const identity = prospectId ? `prospect:${prospectId}` : `profile:${authUserId}`
    if (seen.has(identity)) return null
    seen.add(identity)
    const hierarchyRank = Number(member.hierarchyRank)
    const proposedOwnershipPercentage = member.proposedOwnershipPercentage === null || member.proposedOwnershipPercentage === undefined ? null : Number(member.proposedOwnershipPercentage)
    if (!Number.isInteger(hierarchyRank) || hierarchyRank < 1 || hierarchyRank > 100 || (proposedOwnershipPercentage !== null && (!Number.isFinite(proposedOwnershipPercentage) || proposedOwnershipPercentage < 0 || proposedOwnershipPercentage > 100))) return null
    return { prospectId: prospectId || undefined, authUserId: authUserId || undefined, teamRole: member.teamRole, hierarchyRank, decisionAuthority: member.decisionAuthority, participationScope: String(member.participationScope || '').trim().slice(0, 4000), proposedOwnershipPercentage, proposedIpTreatment: member.proposedIpTreatment }
  })
  return members.every(Boolean) ? members as TeamMemberInput[] : null
}

export async function GET(request: Request) {
  try {
    const profile = await requireProfile(request)
    const sql = db()
    const isAdmin = profile.role === 'admin'
    const teams = await sql`
      SELECT team.*,
        coalesce((SELECT jsonb_agg(jsonb_build_object(
          'id', member.id, 'prospectId', member.prospect_id, 'authUserId', member.auth_user_id,
          'name', coalesce(prospect.display_name, user_profile.display_name),
          'email', coalesce(prospect.business_email, prospect.email, user_profile.email),
          'teamRole', member.team_role, 'hierarchyRank', member.hierarchy_rank,
          'decisionAuthority', member.decision_authority, 'participationScope', member.participation_scope,
          'proposedOwnershipPercentage', member.proposed_ownership_percentage,
          'proposedIpTreatment', member.proposed_ip_treatment
        ) ORDER BY member.hierarchy_rank, coalesce(prospect.display_name, user_profile.display_name))
        FROM venture_team_members member
        LEFT JOIN prospects prospect ON prospect.id = member.prospect_id
        LEFT JOIN user_profiles user_profile ON user_profile.auth_user_id = member.auth_user_id
        WHERE member.team_id = team.id), '[]'::jsonb) AS members
      FROM venture_teams team
      WHERE ${isAdmin}
        OR EXISTS (SELECT 1 FROM venture_team_members member WHERE member.team_id = team.id AND member.auth_user_id = ${profile.authUserId})
        OR (team.project_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM project_memberships membership
          WHERE membership.project_id = team.project_id AND membership.auth_user_id = ${profile.authUserId}
            AND membership.status IN ('project_agreement_signed', 'project_access_approved')
        ))
      ORDER BY team.updated_at DESC
    `
    if (!isAdmin) return NextResponse.json({ teams })
    const [ideas, projects, contacts, profiles] = await Promise.all([
      sql`SELECT prospect.id AS prospect_id, prospect.display_name AS prospect_name, entry->>'id' AS opportunity_id, entry->>'idea' AS title
          FROM prospects prospect CROSS JOIN LATERAL jsonb_array_elements(prospect.opportunity_entries) entry
          WHERE coalesce(entry->>'idea', '') <> '' AND coalesce(entry->>'project', '') = '' ORDER BY prospect.display_name, entry->>'idea'`,
      sql`SELECT id, name AS title FROM projects WHERE status <> 'archived' ORDER BY name`,
      sql`SELECT id, display_name AS name, company_name, team_function FROM prospects ORDER BY display_name`,
      sql`SELECT auth_user_id, display_name AS name, email, role FROM user_profiles WHERE status = 'approved' ORDER BY display_name`,
    ])
    return NextResponse.json({ teams, sources: { ideas, projects }, contacts, profiles })
  } catch (error) {
    const result = apiError(error, 'TEAMS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request)
    const body = await request.json() as Record<string, unknown>
    const sourceType = body.sourceType === 'idea' || body.sourceType === 'project' ? body.sourceType : ''
    const prospectId = typeof body.prospectId === 'string' && UUID.test(body.prospectId) ? body.prospectId : ''
    const opportunityId = typeof body.opportunityId === 'string' ? body.opportunityId.trim() : ''
    const projectId = typeof body.projectId === 'string' && UUID.test(body.projectId) ? body.projectId : ''
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 500) : ''
    const members = parseMembers(body.members)
    if (!sourceType || !title || members === null || (sourceType === 'idea' ? (!prospectId || !opportunityId || projectId) : !projectId)) return NextResponse.json({ error: 'INVALID_TEAM' }, { status: 400 })
    const sql = db()
    const source = sourceType === 'idea'
      ? await sql`SELECT 1 FROM prospects prospect WHERE prospect.id = ${prospectId}::uuid AND EXISTS (SELECT 1 FROM jsonb_array_elements(prospect.opportunity_entries) entry WHERE entry->>'id' = ${opportunityId} AND coalesce(entry->>'idea', '') <> '' AND coalesce(entry->>'project', '') = '')`
      : await sql`SELECT 1 FROM projects WHERE id = ${projectId}::uuid AND status <> 'archived'`
    if (!source.length) return NextResponse.json({ error: 'TEAM_SOURCE_NOT_FOUND' }, { status: 404 })
    const rows = await sql`
      WITH created AS (
        INSERT INTO venture_teams (source_type, prospect_id, opportunity_id, project_id, title, decision_structure, ownership_notes, ip_assignment_notes, legal_preparation_notes, created_by, updated_by)
        VALUES (${sourceType}, ${prospectId || null}::uuid, ${opportunityId || null}, ${projectId || null}::uuid, ${title}, ${String(body.decisionStructure || '').trim().slice(0, 8000)}, ${String(body.ownershipNotes || '').trim().slice(0, 8000)}, ${String(body.ipAssignmentNotes || '').trim().slice(0, 8000)}, ${String(body.legalPreparationNotes || '').trim().slice(0, 8000)}, ${actor.authUserId}, ${actor.authUserId})
        RETURNING id
      ), inserted_members AS (
        INSERT INTO venture_team_members (team_id, prospect_id, auth_user_id, team_role, hierarchy_rank, decision_authority, participation_scope, proposed_ownership_percentage, proposed_ip_treatment)
        SELECT created.id, nullif(member->>'prospectId', '')::uuid, nullif(member->>'authUserId', ''), member->>'teamRole', (member->>'hierarchyRank')::integer, member->>'decisionAuthority', coalesce(member->>'participationScope', ''), nullif(member->>'proposedOwnershipPercentage', '')::numeric, member->>'proposedIpTreatment'
        FROM created CROSS JOIN jsonb_array_elements(${JSON.stringify(members)}::jsonb) member
      ) SELECT id FROM created
    `
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata) VALUES (${actor.authUserId}, 'venture_team.created', 'venture_team', ${String(rows[0].id)}, ${JSON.stringify({ sourceType })}::jsonb)`
    return NextResponse.json({ id: rows[0].id }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'TEAM_CREATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

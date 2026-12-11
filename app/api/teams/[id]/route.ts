import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'
import { isTeamDecisionAuthority, isTeamIpTreatment, isVentureTeamRole } from '../../../../src/lib/venture-team'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function PATCH(request: Request, context: RouteContext<'/api/teams/[id]'>) {
  try {
    const actor = await requireAdmin(request)
    const { id } = await context.params
    if (!UUID.test(id)) return NextResponse.json({ error: 'INVALID_TEAM' }, { status: 400 })
    const body = await request.json() as Record<string, unknown>
    const members = Array.isArray(body.members) ? body.members : null
    if (!members || members.length > 100) return NextResponse.json({ error: 'INVALID_TEAM_MEMBERS' }, { status: 400 })
    const seen = new Set<string>()
    const parsed = members.map((item) => {
      const member = item && typeof item === 'object' ? item as Record<string, unknown> : {}
      const prospectId = typeof member.prospectId === 'string' && UUID.test(member.prospectId) ? member.prospectId : ''
      const authUserId = typeof member.authUserId === 'string' ? member.authUserId.trim() : ''
      const key = prospectId ? `p:${prospectId}` : `u:${authUserId}`
      const rank = Number(member.hierarchyRank)
      const ownership = member.proposedOwnershipPercentage === '' || member.proposedOwnershipPercentage === null || member.proposedOwnershipPercentage === undefined ? null : Number(member.proposedOwnershipPercentage)
      if ((prospectId ? 1 : 0) + (authUserId ? 1 : 0) !== 1 || seen.has(key) || !isVentureTeamRole(member.teamRole) || !isTeamDecisionAuthority(member.decisionAuthority) || !isTeamIpTreatment(member.proposedIpTreatment) || !Number.isInteger(rank) || rank < 1 || rank > 100 || (ownership !== null && (!Number.isFinite(ownership) || ownership < 0 || ownership > 100))) throw new Error('INVALID_TEAM_MEMBERS')
      seen.add(key)
      return { prospectId: prospectId || undefined, authUserId: authUserId || undefined, teamRole: member.teamRole, hierarchyRank: rank, decisionAuthority: member.decisionAuthority, participationScope: String(member.participationScope || '').trim().slice(0, 4000), proposedOwnershipPercentage: ownership, proposedIpTreatment: member.proposedIpTreatment }
    })
    const sql = db()
    const rows = await sql`
      WITH updated AS (
        UPDATE venture_teams SET decision_structure = ${String(body.decisionStructure || '').trim().slice(0, 8000)}, ownership_notes = ${String(body.ownershipNotes || '').trim().slice(0, 8000)}, ip_assignment_notes = ${String(body.ipAssignmentNotes || '').trim().slice(0, 8000)}, legal_preparation_notes = ${String(body.legalPreparationNotes || '').trim().slice(0, 8000)}, updated_by = ${actor.authUserId}, updated_at = now()
        WHERE id = ${id}::uuid RETURNING id
      ), removed AS (DELETE FROM venture_team_members WHERE team_id IN (SELECT id FROM updated)),
      inserted AS (
        INSERT INTO venture_team_members (team_id, prospect_id, auth_user_id, team_role, hierarchy_rank, decision_authority, participation_scope, proposed_ownership_percentage, proposed_ip_treatment)
        SELECT updated.id, nullif(member->>'prospectId', '')::uuid, nullif(member->>'authUserId', ''), member->>'teamRole', (member->>'hierarchyRank')::integer, member->>'decisionAuthority', coalesce(member->>'participationScope', ''), nullif(member->>'proposedOwnershipPercentage', '')::numeric, member->>'proposedIpTreatment'
        FROM updated CROSS JOIN jsonb_array_elements(${JSON.stringify(parsed)}::jsonb) member
      ) SELECT id FROM updated
    `
    if (!rows.length) return NextResponse.json({ error: 'TEAM_NOT_FOUND' }, { status: 404 })
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id) VALUES (${actor.authUserId}, 'venture_team.updated', 'venture_team', ${id})`
    return NextResponse.json({ id })
  } catch (error) {
    const result = apiError(error, 'TEAM_UPDATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status === 500 && error instanceof Error && error.message === 'INVALID_TEAM_MEMBERS' ? 400 : result.status })
  }
}

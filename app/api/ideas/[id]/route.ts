import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'
import { normalizeIdeaLabels } from '../../../../src/lib/idea-classifications'

export const runtime = 'nodejs'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const partnershipValues = ['closed', 'open']
const investmentPathValues = ['undecided', 'crowdfunding', 'accredited_vc', 'both']

async function loadIdea(id: string, authUserId: string, isAdmin: boolean) {
  const rows = await db()`
    SELECT idea.*, owner.display_name AS owner_name, project.name AS project_name,
      (${isAdmin} OR idea.owner_auth_user_id = ${authUserId} OR EXISTS (
        SELECT 1 FROM venture_teams owner_team JOIN venture_team_members owner_member ON owner_member.team_id = owner_team.id
        WHERE owner_team.member_idea_id = idea.id AND owner_member.auth_user_id = ${authUserId} AND owner_member.team_role = 'primary_owner'
      )) AS can_edit,
      (idea.owner_auth_user_id = ${authUserId} OR EXISTS (
        SELECT 1 FROM venture_teams owner_team JOIN venture_team_members owner_member ON owner_member.team_id = owner_team.id
        WHERE owner_team.member_idea_id = idea.id AND owner_member.auth_user_id = ${authUserId} AND owner_member.team_role = 'primary_owner'
      )) AS is_owner,
      EXISTS (SELECT 1 FROM venture_teams relationship_team
        JOIN venture_team_members relationship_member ON relationship_member.team_id = relationship_team.id
        WHERE relationship_team.member_idea_id = idea.id AND relationship_member.auth_user_id = ${authUserId}
          AND relationship_member.team_role <> 'primary_owner' AND idea.owner_auth_user_id <> ${authUserId}) AS is_partner,
      EXISTS (SELECT 1 FROM member_idea_interest_expressions relationship_interest
        WHERE relationship_interest.idea_id = idea.id AND relationship_interest.requester_auth_user_id = ${authUserId}
          AND relationship_interest.status = 'active') AS is_investor,
      EXISTS (SELECT 1 FROM member_idea_watches relationship_watch
        WHERE relationship_watch.idea_id = idea.id AND relationship_watch.auth_user_id = ${authUserId}) AS is_watching,
      coalesce((SELECT jsonb_agg(jsonb_build_object(
        'id', member.id, 'authUserId', member.auth_user_id, 'name', profile.display_name,
        'teamRole', member.team_role, 'decisionAuthority', member.decision_authority,
        'participationScope', member.participation_scope, 'proposedIpTreatment', member.proposed_ip_treatment
      ) ORDER BY member.hierarchy_rank, profile.display_name)
      FROM venture_teams team JOIN venture_team_members member ON member.team_id = team.id
      LEFT JOIN user_profiles profile ON profile.auth_user_id = member.auth_user_id
      WHERE team.member_idea_id = idea.id), '[]'::jsonb) AS team,
      coalesce((SELECT jsonb_agg(request ORDER BY request.created_at DESC)
        FROM member_idea_requests request WHERE request.idea_id = idea.id), '[]'::jsonb) AS governance_requests,
      coalesce((SELECT jsonb_agg(jsonb_build_object('id', participation.id, 'requesterName', profile.display_name,
        'requesterAuthUserId', participation.requester_auth_user_id, 'requestedRole', participation.requested_role,
        'offer', participation.offer, 'experience', participation.experience, 'availability', participation.availability,
        'ownershipExpectation', participation.ownership_expectation, 'status', participation.status, 'createdAt', participation.created_at)
        ORDER BY participation.created_at DESC)
        FROM member_idea_participation_requests participation
        JOIN user_profiles profile ON profile.auth_user_id = participation.requester_auth_user_id
        WHERE participation.idea_id = idea.id), '[]'::jsonb) AS participation_requests,
      coalesce((SELECT count(*)::int FROM member_idea_interest_expressions interest
        WHERE interest.idea_id = idea.id AND interest.status = 'active'), 0) AS interest_count,
      coalesce((SELECT count(*)::int FROM venture_teams team
        JOIN venture_team_members member ON member.team_id = team.id
        WHERE team.member_idea_id = idea.id AND member.team_role <> 'primary_owner'), 0) AS partner_count,
      coalesce((SELECT count(*)::int FROM member_idea_watches watch
        WHERE watch.idea_id = idea.id), 0) AS watching_count,
      coalesce((SELECT count(*)::int FROM member_idea_participation_requests participation
        WHERE participation.idea_id = idea.id AND participation.status IN ('pending_owner', 'pending_admin')), 0) AS waitlist_count,
      coalesce((SELECT count(*)::int FROM venture_teams team
        JOIN venture_team_members member ON member.team_id = team.id
        WHERE team.member_idea_id = idea.id), 0) AS user_count
    FROM member_ideas idea
    JOIN user_profiles owner ON owner.auth_user_id = idea.owner_auth_user_id
    LEFT JOIN projects project ON project.id = idea.project_id
    WHERE idea.id = ${id}::uuid
      AND (${isAdmin} OR idea.owner_auth_user_id = ${authUserId} OR idea.visibility = 'public'
        OR EXISTS (SELECT 1 FROM venture_teams team JOIN venture_team_members member ON member.team_id = team.id
          WHERE team.member_idea_id = idea.id AND member.auth_user_id = ${authUserId}))
  `
  return rows[0]
}

export async function GET(request: Request, context: RouteContext<'/api/ideas/[id]'>) {
  try {
    const profile = await requireProfile(request)
    const { id } = await context.params
    if (!UUID.test(id)) return NextResponse.json({ error: 'INVALID_IDEA' }, { status: 400 })
    const idea = await loadIdea(id, profile.authUserId, profile.role === 'admin')
    if (!idea) return NextResponse.json({ error: 'IDEA_NOT_FOUND' }, { status: 404 })
    const canEdit = Boolean(idea.can_edit)
    if (!canEdit) {
      idea.financial_plan = { publicSummary: idea.financial_plan?.publicSummary || '' }
      idea.business_plan = { problem: idea.business_plan?.problem || '', solution: idea.business_plan?.solution || '', customer: idea.business_plan?.customer || '', businessModel: idea.business_plan?.businessModel || '' }
      idea.governance_requests = []
      idea.participation_requests = []
    }
    return NextResponse.json({ idea })
  } catch (error) {
    const result = apiError(error, 'IDEA_DETAIL_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function PATCH(request: Request, context: RouteContext<'/api/ideas/[id]'>) {
  try {
    const actor = await requireProfile(request)
    if (actor.role === 'client') return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const { id } = await context.params
    if (!UUID.test(id)) return NextResponse.json({ error: 'INVALID_IDEA' }, { status: 400 })
    const sql = db()
    const currentRows = await sql`SELECT * FROM member_ideas WHERE id = ${id}::uuid`
    const current = currentRows[0]
    if (!current) return NextResponse.json({ error: 'IDEA_NOT_FOUND' }, { status: 404 })
    if (actor.role !== 'admin' && current.owner_auth_user_id !== actor.authUserId) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    const body = await request.json() as Record<string, unknown>
    const title = String(body.title ?? current.title).trim().slice(0, 160)
    const brief = String(body.brief ?? current.brief).trim().slice(0, 600)
    const description = String(body.description ?? current.description).trim().slice(0, 12000)
    const imageUrl = String(body.imageUrl ?? current.image_url).trim()
    const industries = normalizeIdeaLabels(body.industries !== undefined ? body.industries : body.industry !== undefined ? (String(body.industry).trim() ? [body.industry] : []) : current.industries)
    const categories = normalizeIdeaLabels(body.categories !== undefined ? body.categories : body.category !== undefined ? (String(body.category).trim() ? [body.category] : []) : current.categories)
    const subCategories = normalizeIdeaLabels(body.subCategories !== undefined ? body.subCategories : body.subCategory !== undefined ? (String(body.subCategory).trim() ? [body.subCategory] : []) : current.sub_categories)
    if (!industries || !categories || !subCategories) return NextResponse.json({ error: 'INVALID_CLASSIFICATION_LABELS' }, { status: 400 })
    const industry = industries[0] || ''
    const category = categories[0] || ''
    const subCategory = subCategories[0] || ''
    const partnershipStatus = partnershipValues.includes(String(body.partnershipStatus)) ? String(body.partnershipStatus) : String(current.partnership_status)
    const investmentPath = investmentPathValues.includes(String(body.investmentPath)) ? String(body.investmentPath) : String(current.investment_path)
    const acceptsInterest = typeof body.acceptsNonbindingInterest === 'boolean' ? body.acceptsNonbindingInterest : Boolean(current.accepts_nonbinding_interest)
    const businessPlan = body.businessPlan && typeof body.businessPlan === 'object' ? body.businessPlan : current.business_plan
    const financialPlan = body.financialPlan && typeof body.financialPlan === 'object' ? body.financialPlan : current.financial_plan
    if (!title || imageUrl.length > 2_800_000 || JSON.stringify(businessPlan).length > 120000 || JSON.stringify(financialPlan).length > 120000) return NextResponse.json({ error: 'INVALID_IDEA' }, { status: 400 })
    const rows = await sql`
      UPDATE member_ideas SET title = ${title}, brief = ${brief}, description = ${description},
        image_url = ${imageUrl}, industry = ${industry}, category = ${category}, sub_category = ${subCategory},
        industries = ${JSON.stringify(industries)}::jsonb, categories = ${JSON.stringify(categories)}::jsonb,
        sub_categories = ${JSON.stringify(subCategories)}::jsonb,
        partnership_status = ${partnershipStatus}, investment_path = ${investmentPath},
        accepts_nonbinding_interest = ${acceptsInterest}, business_plan = ${JSON.stringify(businessPlan)}::jsonb,
        financial_plan = ${JSON.stringify(financialPlan)}::jsonb, updated_by = ${actor.authUserId}, updated_at = now()
      WHERE id = ${id}::uuid RETURNING *
    `
    await sql`UPDATE venture_teams SET title = ${title}, updated_by = ${actor.authUserId}, updated_at = now() WHERE member_idea_id = ${id}::uuid`
    await sql`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id)
      VALUES (${actor.authUserId}, 'member_idea.updated', 'member_idea', ${id})`
    return NextResponse.json({ idea: rows[0] })
  } catch (error) {
    const result = apiError(error, 'IDEA_UPDATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

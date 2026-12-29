import { memberIdeaProjectSlug } from '../lib/member-ideas'
import { db } from './database'

export async function approveMemberIdeaChange(
  sql: ReturnType<typeof db>,
  ideaId: string,
  requestType: string,
  actorId: string,
) {
  if (requestType === 'public_visibility') {
    await sql`UPDATE member_ideas SET visibility = 'public', updated_by = ${actorId}, updated_at = now() WHERE id = ${ideaId}::uuid`
    return
  }
  if (requestType === 'private_visibility') {
    await sql`UPDATE member_ideas SET visibility = 'private', updated_by = ${actorId}, updated_at = now() WHERE id = ${ideaId}::uuid`
    return
  }
  if (requestType === 'investment_readiness') {
    await sql`UPDATE member_ideas SET investment_readiness = 'ready', accepts_nonbinding_interest = true, updated_by = ${actorId}, updated_at = now() WHERE id = ${ideaId}::uuid`
    return
  }
  if (requestType !== 'project_conversion') return

  const ideas = await sql`SELECT id, title, brief, description, industry, category, sub_category, owner_auth_user_id, project_id FROM member_ideas WHERE id = ${ideaId}::uuid`
  const idea = ideas[0]
  if (!idea) throw new Error('IDEA_NOT_FOUND')

  if (idea.project_id) {
    await sql`UPDATE member_ideas SET lifecycle_stage = 'project', updated_by = ${actorId}, updated_at = now() WHERE id = ${ideaId}::uuid`
    return
  }

  const slug = memberIdeaProjectSlug(String(idea.title), ideaId)
  const projects = await sql`
    INSERT INTO projects (name, slug, description, industry, category, sub_category, status, access_level, created_by, updated_by)
    VALUES (${String(idea.title)}, ${slug}, ${String(idea.description || idea.brief || '')}, ${String(idea.industry || '')}, ${String(idea.category || '')}, ${String(idea.sub_category || '')}, 'draft', 'internal', ${actorId}, ${actorId})
    ON CONFLICT (slug) DO UPDATE SET updated_by = EXCLUDED.updated_by, updated_at = now()
    RETURNING id
  `
  const projectId = String(projects[0].id)
  await sql`
    INSERT INTO legal_project_groups (project_id, title, created_by, updated_by)
    VALUES (${projectId}::uuid, ${String(idea.title)}, ${actorId}, ${actorId})
    ON CONFLICT (project_id) DO UPDATE SET title = EXCLUDED.title, updated_by = EXCLUDED.updated_by, updated_at = now()
  `
  await sql`
    INSERT INTO project_memberships (project_id, auth_user_id, project_role, status)
    VALUES (${projectId}::uuid, ${String(idea.owner_auth_user_id)}, 'owner', 'project_review_pending')
    ON CONFLICT (project_id, auth_user_id) DO UPDATE SET project_role = 'owner', updated_at = now()
  `
  await sql`
    UPDATE member_ideas
    SET lifecycle_stage = 'project', project_id = ${projectId}::uuid, updated_by = ${actorId}, updated_at = now()
    WHERE id = ${ideaId}::uuid
  `
}

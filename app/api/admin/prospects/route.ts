import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'
import { normalizeProspectContactRecord, normalizeUsPhone, normalizeWebsiteUrl } from '../../../../src/lib/prospect-contact'
import { parseProspectTools } from '../../../../src/lib/tools'
import { parseProspectScoreEntries } from '../../../../src/lib/prospect-score-entries'
import { legacyScoreEntries, parseProspectOpportunities } from '../../../../src/lib/prospect-opportunities'
import { parseProspectTeamFunction } from '../../../../src/lib/prospect-team'
import { syncProspectTools } from '../../../../src/server/prospect-tools'

export const runtime = 'nodejs'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const sql = db()
    const prospects = await sql`
      SELECT id, display_name, contact_title, company_name, email, business_email, phone, business_phone,
        industry, team_function, website_url, facebook_url, instagram_url, linkedin_url, x_url, youtube_url, tiktok_url,
        status, engagement_entries, idea_entries, project_entries, opportunity_entries,
        problem_statement, desired_outcomes, proposed_solution, ideas,
        decision_process, budget_range, target_timeline, next_step, notes, created_at, updated_at
      FROM prospects
      ORDER BY created_at DESC
    `
    return NextResponse.json({ prospects: prospects.map(prospect => normalizeProspectContactRecord(prospect as typeof prospect & { phone: string; business_phone: string; website_url: string })) })
  } catch (error) {
    const result = apiError(error, 'PROSPECTS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request)
    const body = await request.json() as {
      displayName?: string
      contactTitle?: string
      companyName?: string
      email?: string
      businessEmail?: string
      phone?: string
      businessPhone?: string
      websiteUrl?: string
      industry?: string
      teamFunction?: unknown
      facebookUrl?: string
      instagramUrl?: string
      linkedinUrl?: string
      xUrl?: string
      youtubeUrl?: string
      tiktokUrl?: string
      tools?: unknown
      engagementEntries?: unknown
      ideaEntries?: unknown
      projectEntries?: unknown
      opportunityEntries?: unknown
      problemStatement?: string
      desiredOutcomes?: string
      proposedSolution?: string
      ideas?: string
      decisionProcess?: string
      budgetRange?: string
      targetTimeline?: string
      nextStep?: string
      notes?: string
    }
    const displayName = body.displayName?.trim() || ''
    const contactTitle = body.contactTitle?.trim() || ''
    const companyName = body.companyName?.trim() || ''
    const email = body.email?.trim().toLowerCase() || ''
    const businessEmail = body.businessEmail?.trim().toLowerCase() || ''
    const phone = normalizeUsPhone(body.phone || '')
    const businessPhone = normalizeUsPhone(body.businessPhone || '')
    const websiteUrl = normalizeWebsiteUrl(body.websiteUrl || '')
    const industry = body.industry?.trim() || ''
    const teamFunction = parseProspectTeamFunction(body.teamFunction)
    const socialUrls = {
      facebookUrl: normalizeWebsiteUrl(body.facebookUrl || ''), instagramUrl: normalizeWebsiteUrl(body.instagramUrl || ''),
      linkedinUrl: normalizeWebsiteUrl(body.linkedinUrl || ''), xUrl: normalizeWebsiteUrl(body.xUrl || ''),
      youtubeUrl: normalizeWebsiteUrl(body.youtubeUrl || ''), tiktokUrl: normalizeWebsiteUrl(body.tiktokUrl || ''),
    }
    const tools = parseProspectTools(body.tools)
    const opportunityEntries = parseProspectOpportunities(body.opportunityEntries ?? [])
    const legacyEntries = opportunityEntries ? legacyScoreEntries(opportunityEntries) : null
    const engagementEntries = legacyEntries?.engagementEntries ?? parseProspectScoreEntries(body.engagementEntries ?? [], { includeInitiated: true })
    const ideaEntries = legacyEntries?.ideaEntries ?? parseProspectScoreEntries(body.ideaEntries ?? [], { includeInitiated: true })
    const projectEntries = legacyEntries?.projectEntries ?? parseProspectScoreEntries(body.projectEntries ?? [])
    const problemStatement = body.problemStatement?.trim() || ''
    const desiredOutcomes = body.desiredOutcomes?.trim() || ''
    const proposedSolution = body.proposedSolution?.trim() || ''
    const ideas = opportunityEntries?.map((entry) => entry.idea).filter(Boolean).join('\n') || body.ideas?.trim() || ''
    const decisionProcess = body.decisionProcess?.trim() || ''
    const budgetRange = body.budgetRange?.trim() || ''
    const targetTimeline = body.targetTimeline?.trim() || ''
    const nextStep = body.nextStep?.trim() || ''
    const notes = body.notes?.trim() || ''

    if (!displayName || displayName.length > 120) {
      return NextResponse.json({ error: 'Enter a prospect name of 120 characters or fewer.' }, { status: 400 })
    }
    if (tools === null) return NextResponse.json({ error: 'Enter up to 50 valid tools with names and notes within the allowed lengths.' }, { status: 400 })
    const discoveryFields = [problemStatement, desiredOutcomes, proposedSolution, ideas, decisionProcess, nextStep, notes]
    if (contactTitle.length > 120 || companyName.length > 160 || industry.length > 160 || teamFunction === null || email.length > 254 || businessEmail.length > 254 || [websiteUrl, ...Object.values(socialUrls)].some(value => (value?.length || 0) > 2048) || budgetRange.length > 120 || targetTimeline.length > 120 || discoveryFields.some(value => value.length > 4000) || opportunityEntries === null || engagementEntries === null || ideaEntries === null || projectEntries === null) {
      return NextResponse.json({ error: 'One or more prospect fields exceed the allowed length.' }, { status: 400 })
    }
    if (email && !EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address or leave the email blank.' }, { status: 400 })
    }
    if (businessEmail && !EMAIL_PATTERN.test(businessEmail)) {
      return NextResponse.json({ error: 'Enter a valid business email address or leave it blank.' }, { status: 400 })
    }
    if (phone === null || businessPhone === null) {
      return NextResponse.json({ error: 'Enter each phone number with a 10-digit US number or leave it blank.' }, { status: 400 })
    }
    if (websiteUrl === null) {
      return NextResponse.json({ error: 'Enter a valid website such as example.com or www.example.com.' }, { status: 400 })
    }
    if (Object.values(socialUrls).some(value => value === null)) return NextResponse.json({ error: 'Enter valid social profile URLs or leave them blank.' }, { status: 400 })

    const sql = db()
    const rows = await sql`
      INSERT INTO prospects (
        display_name, contact_title, company_name, email, business_email, phone, business_phone,
        industry, team_function, website_url, facebook_url, instagram_url, linkedin_url, x_url, youtube_url, tiktok_url,
        status, engagement_entries, idea_entries, project_entries, opportunity_entries,
        problem_statement, desired_outcomes, proposed_solution, ideas,
        decision_process, budget_range, target_timeline, next_step, notes, created_by
      ) VALUES (
        ${displayName}, ${contactTitle}, ${companyName}, ${email}, ${businessEmail}, ${phone}, ${businessPhone},
        ${industry}, ${teamFunction}, ${websiteUrl}, ${socialUrls.facebookUrl}, ${socialUrls.instagramUrl}, ${socialUrls.linkedinUrl}, ${socialUrls.xUrl}, ${socialUrls.youtubeUrl}, ${socialUrls.tiktokUrl},
        'discovery', ${JSON.stringify(engagementEntries)}::jsonb, ${JSON.stringify(ideaEntries)}::jsonb, ${JSON.stringify(projectEntries)}::jsonb, ${JSON.stringify(opportunityEntries)}::jsonb,
        ${problemStatement}, ${desiredOutcomes}, ${proposedSolution}, ${ideas},
        ${decisionProcess}, ${budgetRange}, ${targetTimeline}, ${nextStep}, ${notes}, ${actor.authUserId}
      )
      RETURNING id, display_name, contact_title, company_name, email, business_email, phone, business_phone,
        industry, team_function, website_url, facebook_url, instagram_url, linkedin_url, x_url, youtube_url, tiktok_url,
        status, engagement_entries, idea_entries, project_entries, opportunity_entries,
        problem_statement, desired_outcomes, proposed_solution, ideas,
        decision_process, budget_range, target_timeline, next_step, notes, created_at, updated_at
    `
    await syncProspectTools(sql, String(rows[0].id), actor.authUserId, tools)
    await sql`
      INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, 'prospect.created', 'prospect', ${String(rows[0].id)}, '{}'::jsonb)
    `
    return NextResponse.json({ prospect: rows[0] }, { status: 201 })
  } catch (error) {
    const result = apiError(error, 'PROSPECT_CREATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    await requireProfile(request)
    const sql = db()
    const [industries, classifications] = await Promise.all([
      sql`SELECT name FROM project_industries ORDER BY lower(name)`,
      sql`SELECT classification_type, name, parent_name FROM project_classification_pages
        WHERE classification_type IN ('category', 'subcategory')
        ORDER BY classification_type, lower(name)`,
    ])
    return NextResponse.json({ industries, classifications })
  } catch (error) {
    const result = apiError(error, 'IDEA_CLASSIFICATIONS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

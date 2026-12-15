import { NextResponse } from 'next/server'
import { apiError, requireAdmin } from '../../../../src/server/authorization'
import { db } from '../../../../src/server/database'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    await requireAdmin(request)
    const body = await request.json() as { authUserId?: string; enabled?: boolean }
    const response = NextResponse.json({ enabled: Boolean(body.enabled) })
    if (!body.enabled) {
      response.cookies.set('osai_view_as', '', { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 0 })
      return response
    }
    if (!body.authUserId) return NextResponse.json({ error: 'VIEW_AS_TARGET_REQUIRED' }, { status: 400 })
    const rows = await db()`SELECT auth_user_id, role FROM user_profiles WHERE auth_user_id = ${body.authUserId} LIMIT 1`
    if (!rows[0]) return NextResponse.json({ error: 'VIEW_AS_TARGET_NOT_FOUND' }, { status: 404 })
    response.cookies.set('osai_view_as', String(rows[0].auth_user_id), { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 60 * 60 * 24 * 7 })
    return response
  } catch (error) {
    const result = apiError(error, 'VIEW_AS_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

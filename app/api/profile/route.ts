import { auth, clerkClient } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { apiError, requireProfile } from '../../../src/server/authorization'
import { db } from '../../../src/server/database'

export const runtime = 'nodejs'

export async function PATCH(request: Request) {
  try {
    const actor = await requireProfile(request)
    const session = await auth()
    if (!session.userId) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
    const body = await request.json() as { firstName?: string; lastName?: string }
    const firstName = String(body.firstName || '').trim().slice(0, 100)
    const lastName = String(body.lastName || '').trim().slice(0, 100)
    if (!firstName || !lastName) return NextResponse.json({ error: 'PROFILE_NAME_REQUIRED' }, { status: 400 })
    const displayName = `${firstName} ${lastName}`
    const client = await clerkClient()
    await client.users.updateUser(session.userId, { firstName, lastName })
    await db()`UPDATE user_profiles SET display_name = ${displayName}, updated_at = now() WHERE auth_user_id = ${actor.authUserId}`
    await db()`INSERT INTO audit_events (actor_auth_user_id, action, target_type, target_id, metadata)
      VALUES (${actor.authUserId}, 'profile.name_updated', 'user_profile', ${actor.authUserId}, ${JSON.stringify({ displayName })}::jsonb)`
    return NextResponse.json({ profile: { ...actor, displayName } })
  } catch (error) {
    const result = apiError(error, 'PROFILE_UPDATE_FAILED')
    return NextResponse.json({ error: result.message }, { status: result.status })
  }
}

import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// GET /api/settings — fetch current user's profile
// PATCH /api/settings — update profile
export const GET = withErrorHandler(async () => {
  const user = await getCurrentUserId().then((id) => db.user.findUnique({ where: { id } }))
  if (!user) return err('user not found', 404)
  return ok({
    id: user.id, email: user.email, name: user.name, role: user.role, status: user.status,
    title: user.title, phone: user.phone, timezone: user.timezone, avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  })
})

export const PATCH = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const before = await db.user.findUnique({ where: { id: userId } })
  if (!before) return err('user not found', 404)

  const data: Record<string, unknown> = {}
  for (const k of ['name', 'title', 'phone', 'timezone', 'avatarUrl']) {
    if (k in body) data[k] = body[k] === null ? null : String(body[k])
  }
  const after = await db.user.update({ where: { id: userId }, data })
  await audit({ userId, action: 'update', entity: 'user', entityId: userId, before, after })
  return ok({
    id: after.id, email: after.email, name: after.name, role: after.role, status: after.status,
    title: after.title, phone: after.phone, timezone: after.timezone, avatarUrl: after.avatarUrl,
  })
})

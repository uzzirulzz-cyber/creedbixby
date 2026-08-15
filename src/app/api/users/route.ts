import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const users = await db.user.findMany({ select: { id: true, email: true, name: true, role: true, status: true, title: true, phone: true, timezone: true, lastLoginAt: true, createdAt: true }, orderBy: { createdAt: 'asc' } })
  return ok(users)
})

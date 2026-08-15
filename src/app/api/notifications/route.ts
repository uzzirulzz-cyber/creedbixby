import { db } from '@/lib/db'
import { getCurrentUserId } from '@/lib/session'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const userId = await getCurrentUserId()
  const notifs = await db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 })
  return ok(notifs)
})

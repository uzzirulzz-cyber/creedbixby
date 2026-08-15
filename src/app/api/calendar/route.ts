import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const upcoming = url.searchParams.get('upcoming') === 'true'
  const now = new Date()
  const where = upcoming ? { startAt: { gte: now } } : {}
  const events = await db.calendarEvent.findMany({
    where,
    include: { contact: { select: { id: true, firstName: true, lastName: true, email: true } }, user: { select: { id: true, name: true } } },
    orderBy: { startAt: 'asc' },
    take: 100,
  })
  return ok(events)
})

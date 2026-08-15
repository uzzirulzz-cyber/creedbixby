import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// POST /api/calendar/create { title, startAt, endAt, ... } create event
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const title = String(body.title ?? '').trim()
  const startAt = body.startAt ? String(body.startAt) : null
  const endAt = body.endAt ? String(body.endAt) : null
  if (!title || !startAt || !endAt) return err('title, startAt and endAt are required', 422)

  const event = await db.calendarEvent.create({
    data: {
      title,
      description: body.description ? String(body.description) : null,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      location: body.location ? String(body.location) : null,
      meetUrl: body.meetUrl ? String(body.meetUrl) : 'https://meet.google.com/new',
      contactId: body.contactId ? String(body.contactId) : null,
      userId,
      source: 'manual',
    },
  })
  await audit({ userId, action: 'create', entity: 'calendar_event', entityId: event.id, after: event })
  return ok(event)
})

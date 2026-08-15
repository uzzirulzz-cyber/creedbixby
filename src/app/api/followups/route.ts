import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, notFound, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const status = url.searchParams.get('status')
  const leadId = url.searchParams.get('leadId')
  const where: Record<string, unknown> = {}
  if (status && status !== 'all') where.status = status
  if (leadId) where.leadId = leadId
  const followUps = await db.followUp.findMany({
    where,
    include: {
      lead: { select: { id: true, name: true } },
      contact: { select: { id: true, firstName: true, lastName: true } },
      owner: { select: { id: true, name: true, email: true } },
    },
    orderBy: { dueAt: 'asc' },
    take: 200,
  })
  return ok(followUps)
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const title = String(body.title ?? '').trim()
  const dueAt = body.dueAt ? String(body.dueAt) : null
  if (!title || !dueAt) return err('title and dueAt are required', 422)

  const fu = await db.followUp.create({
    data: {
      title,
      body: body.body ? String(body.body) : null,
      leadId: body.leadId ? String(body.leadId) : null,
      contactId: body.contactId ? String(body.contactId) : null,
      ownerId: userId,
      type: typeof body.type === 'string' ? body.type : 'call',
      dueAt: new Date(dueAt),
      status: 'pending',
    },
    include: { lead: { select: { id: true, name: true } }, owner: { select: { id: true, name: true } } },
  })
  await audit({ userId, action: 'create', entity: 'followup', entityId: fu.id, after: fu })
  return ok(fu)
})

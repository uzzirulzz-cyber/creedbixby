import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, err, withErrorHandler, parseBody } from '@/lib/api'
import { parseTags } from '@/lib/crm'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const contact = await db.contact.findUnique({
    where: { id },
    include: {
      company: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true, email: true } },
      leads: { select: { id: true, name: true, stage: true, value: true } },
      followUps: { orderBy: { dueAt: 'desc' }, take: 10 },
      emails: { orderBy: { createdAt: 'desc' }, take: 10 },
      events: { orderBy: { startAt: 'desc' }, take: 10 },
    },
  })
  if (!contact) return notFound('Contact not found')
  return ok({ ...contact, tags: parseTags(contact.tags) })
})

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const before = await db.contact.findUnique({ where: { id } })
  if (!before) return notFound('Contact not found')

  const data: Record<string, unknown> = {}
  for (const key of ['firstName', 'lastName', 'email', 'phone', 'title', 'companyId', 'source', 'linkedin', 'twitter']) {
    if (key in body) data[key] = body[key] === null ? null : String(body[key])
  }
  if ('tags' in body && Array.isArray(body.tags)) data.tags = JSON.stringify(body.tags.filter((x): x is string => typeof x === 'string'))

  const after = await db.contact.update({ where: { id }, data })
  await audit({ userId, action: 'update', entity: 'contact', entityId: id, before, after })
  return ok({ ...after, tags: parseTags(after.tags) })
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const userId = await getCurrentUserId()
  const before = await db.contact.findUnique({ where: { id } })
  if (!before) return notFound('Contact not found')
  await db.contact.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'contact', entityId: id, before })
  return ok({ id })
})

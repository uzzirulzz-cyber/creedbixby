import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, notFound, withErrorHandler, parseBody } from '@/lib/api'
import { parseTags } from '@/lib/crm'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const companyId = url.searchParams.get('companyId')
  const q = url.searchParams.get('q')
  const where: Record<string, unknown> = {}
  if (companyId) where.companyId = companyId
  if (q) where.OR = [{ firstName: { contains: q } }, { lastName: { contains: q } }, { email: { contains: q } }]

  const contacts = await db.contact.findMany({
    where,
    include: {
      company: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 500,
  })
  return ok(contacts.map((c) => ({ ...c, tags: parseTags(c.tags) })))
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const firstName = String(body.firstName ?? '').trim()
  const lastName = String(body.lastName ?? '').trim()
  if (!firstName || !lastName) return err('firstName and lastName are required', 422)

  const tags = Array.isArray(body.tags) ? body.tags.filter((x): x is string => typeof x === 'string') : []
  const contact = await db.contact.create({
    data: {
      firstName,
      lastName,
      email: body.email ? String(body.email) : null,
      phone: body.phone ? String(body.phone) : null,
      title: body.title ? String(body.title) : null,
      companyId: body.companyId ? String(body.companyId) : null,
      ownerId: userId,
      source: typeof body.source === 'string' ? body.source : null,
      linkedin: typeof body.linkedin === 'string' ? body.linkedin : null,
      twitter: typeof body.twitter === 'string' ? body.twitter : null,
      tags: JSON.stringify(tags),
    },
  })
  await audit({ userId, action: 'create', entity: 'contact', entityId: contact.id, after: contact })
  return ok({ ...contact, tags })
})

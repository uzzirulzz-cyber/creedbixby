import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, notFound, withErrorHandler, parseBody } from '@/lib/api'
import { parseTags } from '@/lib/crm'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const q = url.searchParams.get('q')
  const where: Record<string, unknown> = {}
  if (q) where.OR = [{ name: { contains: q } }, { industry: { contains: q } }, { city: { contains: q } }]

  const companies = await db.company.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { contacts: true, leads: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 500,
  })
  return ok(companies.map((c) => ({ ...c, tags: parseTags(c.tags) })))
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const name = String(body.name ?? '').trim()
  if (!name) return err('name is required', 422)
  const tags = Array.isArray(body.tags) ? body.tags.filter((x): x is string => typeof x === 'string') : []
  const company = await db.company.create({
    data: {
      name,
      website: body.website ? String(body.website) : null,
      industry: body.industry ? String(body.industry) : null,
      size: body.size ? String(body.size) : null,
      revenue: body.revenue ? String(body.revenue) : null,
      phone: body.phone ? String(body.phone) : null,
      address: body.address ? String(body.address) : null,
      city: body.city ? String(body.city) : null,
      country: body.country ? String(body.country) : null,
      description: body.description ? String(body.description) : null,
      ownerId: userId,
      tags: JSON.stringify(tags),
    },
  })
  await audit({ userId, action: 'create', entity: 'company', entityId: company.id, after: company })
  return ok({ ...company, tags })
})

import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { LEAD_STAGES, parseTags } from '@/lib/crm'
import { recordEvent, fireWebhooks } from '@/lib/events'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const stage = url.searchParams.get('stage')
  const q = url.searchParams.get('q')
  const source = url.searchParams.get('source')
  const sort = url.searchParams.get('sort') ?? 'createdAt'
  const dir = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc'

  const where: Record<string, unknown> = {}
  if (stage && stage !== 'all') where.stage = stage
  if (source && source !== 'all') where.source = source
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
      { company: { contains: q } },
    ]
  }

  const orderBy: Record<string, 'asc' | 'desc'> = { [sort]: dir }

  const leads = await db.lead.findMany({
    where,
    orderBy,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      companyRel: { select: { id: true, name: true } },
      contact: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
    take: 500,
  })

  const data = leads.map((l) => ({ ...l, tags: parseTags(l.tags) }))
  return ok(data)
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()

  const name = String(body.name ?? '').trim()
  if (!name) return err('name is required', 422)

  const stage = LEAD_STAGES.find((s) => s.id === body.stage) ? String(body.stage) : 'new'
  const tags = Array.isArray(body.tags) ? body.tags.filter((x): x is string => typeof x === 'string') : []

  const lead = await db.lead.create({
    data: {
      name,
      email: body.email ? String(body.email) : null,
      phone: body.phone ? String(body.phone) : null,
      company: body.company ? String(body.company) : null,
      companyId: body.companyId ? String(body.companyId) : null,
      contactId: body.contactId ? String(body.contactId) : null,
      stage,
      status: stage,
      value: typeof body.value === 'number' ? body.value : 0,
      currency: typeof body.currency === 'string' ? body.currency : 'USD',
      probability: typeof body.probability === 'number' ? body.probability : 0,
      source: typeof body.source === 'string' ? body.source : null,
      ownerId: userId,
      assigneeId: typeof body.assigneeId === 'string' ? body.assigneeId : null,
      expectedCloseDate: typeof body.expectedCloseDate === 'string' ? new Date(body.expectedCloseDate) : null,
      tags: JSON.stringify(tags),
      notes: typeof body.notes === 'string' ? body.notes : null,
      aiScore: typeof body.aiScore === 'number' ? body.aiScore : null,
      aiSummary: typeof body.aiSummary === 'string' ? body.aiSummary : null,
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
    },
  })

  await Promise.all([
    audit({ userId, action: 'create', entity: 'lead', entityId: lead.id, after: lead }),
    recordEvent({ userId, type: 'lead_created', entity: 'lead', entityId: lead.id, value: lead.value, meta: { stage, source: lead.source } }),
    fireWebhooks('lead.created', lead),
  ])

  return ok({ ...lead, tags })
})

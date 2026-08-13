import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, notFound, withErrorHandler, parseBody } from '@/lib/api'
import { LEAD_STAGES, parseTags, statusProbability } from '@/lib/crm'
import { recordEvent, fireWebhooks } from '@/lib/events'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const lead = await db.lead.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      companyRel: { select: { id: true, name: true } },
      contact: { select: { id: true, firstName: true, lastName: true, email: true } },
      followUps: { include: { owner: { select: { id: true, name: true } } }, orderBy: { dueAt: 'desc' }, take: 20 },
      payments: { orderBy: { createdAt: 'desc' }, take: 10 },
      tasks: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  })
  if (!lead) return notFound('Lead not found')
  return ok({ ...lead, tags: parseTags(lead.tags) })
})

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()

  const before = await db.lead.findUnique({ where: { id } })
  if (!before) return notFound('Lead not found')

  const data: Record<string, unknown> = {}
  for (const key of ['name', 'email', 'phone', 'company', 'companyId', 'contactId', 'source', 'assigneeId', 'notes', 'aiSummary']) {
    if (key in body) data[key] = body[key] === null ? null : String(body[key])
  }
  if ('stage' in body && LEAD_STAGES.find((s) => s.id === body.stage)) {
    data.stage = String(body.stage)
    data.status = String(body.stage)
    data.probability = statusProbability(String(body.stage))
  }
  if ('value' in body && typeof body.value === 'number') data.value = body.value
  if ('currency' in body && typeof body.currency === 'string') data.currency = body.currency
  if ('probability' in body && typeof body.probability === 'number') data.probability = body.probability
  if ('expectedCloseDate' in body) data.expectedCloseDate = body.expectedCloseDate ? new Date(String(body.expectedCloseDate)) : null
  if ('tags' in body && Array.isArray(body.tags)) data.tags = JSON.stringify(body.tags.filter((x): x is string => typeof x === 'string'))
  if ('aiScore' in body && typeof body.aiScore === 'number') data.aiScore = body.aiScore

  const after = await db.lead.update({ where: { id }, data })

  const promises: Promise<unknown>[] = [
    audit({ userId, action: 'update', entity: 'lead', entityId: id, before, after }),
  ]
  if (data.stage === 'won') {
    promises.push(recordEvent({ userId, type: 'deal_won', entity: 'lead', entityId: id, value: after.value, meta: { stage: 'won' } }))
    promises.push(fireWebhooks('deal.won', after))
  } else if (data.stage === 'lost') {
    promises.push(recordEvent({ userId, type: 'deal_lost', entity: 'lead', entityId: id, value: after.value }))
    promises.push(fireWebhooks('deal.lost', after))
  } else {
    promises.push(fireWebhooks('lead.updated', after))
  }
  await Promise.all(promises)

  return ok({ ...after, tags: parseTags(after.tags) })
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const userId = await getCurrentUserId()
  const before = await db.lead.findUnique({ where: { id } })
  if (!before) return notFound('Lead not found')
  await db.lead.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'lead', entityId: id, before })
  await fireWebhooks('lead.deleted', { id })
  return ok({ id })
})

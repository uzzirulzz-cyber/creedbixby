import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'
import { LEAD_STAGES, parseTags } from '@/lib/crm'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const leads = await db.lead.findMany({ select: { id: true, name: true, stage: true, value: true, currency: true, probability: true, ownerId: true, assigneeId: true, companyId: true, expectedCloseDate: true, createdAt: true, tags: true } })
  const pipeline = LEAD_STAGES.map((s) => {
    const items = leads.filter((l) => l.stage === s.id)
    return {
      stage: s.id,
      label: s.label,
      color: s.color,
      count: items.length,
      value: items.reduce((sum, l) => sum + l.value, 0),
      items: items.map((l) => ({ ...l, tags: parseTags(l.tags) })),
    }
  })
  return ok(pipeline)
})

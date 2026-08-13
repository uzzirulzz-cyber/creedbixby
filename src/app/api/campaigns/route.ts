import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { CAMPAIGN_CHANNELS } from '@/lib/crm'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const status = url.searchParams.get('status')
  const where: Record<string, unknown> = {}
  if (status && status !== 'all') where.status = status
  const campaigns = await db.campaign.findMany({
    where,
    include: { owner: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  return ok(campaigns)
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const name = String(body.name ?? '').trim()
  if (!name) return err('name is required', 422)
  const channel = CAMPAIGN_CHANNELS.find((c) => c === body.channel) ? String(body.channel) : 'email'
  const campaign = await db.campaign.create({
    data: {
      name,
      description: body.description ? String(body.description) : null,
      channel,
      status: typeof body.status === 'string' ? body.status : 'draft',
      startDate: body.startDate ? new Date(String(body.startDate)) : null,
      endDate: body.endDate ? new Date(String(body.endDate)) : null,
      budget: typeof body.budget === 'number' ? body.budget : null,
      spent: typeof body.spent === 'number' ? body.spent : 0,
      ownerId: userId,
    },
  })
  await audit({ userId, action: 'create', entity: 'campaign', entityId: campaign.id, after: campaign })
  return ok(campaign)
})

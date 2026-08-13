import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// PATCH /api/integrations/{provider} { status?, config? }
// Upserts — if the integration row doesn't exist, creates it.
export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ provider: string }> }) => {
  const { provider } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const existing = await db.integration.findUnique({ where: { provider } })

  const data: Record<string, unknown> = {}
  if (typeof body.status === 'string') data.status = body.status
  if (body.config && typeof body.config === 'object') data.config = JSON.stringify(body.config)
  if (body.status === 'connected') data.lastSyncAt = new Date()

  let after
  if (existing) {
    after = await db.integration.update({ where: { provider }, data })
    await audit({ userId, action: 'update', entity: 'integration', entityId: after.id, before: existing, after })
  } else {
    after = await db.integration.create({ data: { provider, status: typeof body.status === 'string' ? body.status : 'disconnected', config: typeof data.config === 'string' ? data.config : '{}' } })
    await audit({ userId, action: 'create', entity: 'integration', entityId: after.id, after })
  }
  return ok({ ...after, config: after.config ? JSON.parse(after.config) : {} })
})

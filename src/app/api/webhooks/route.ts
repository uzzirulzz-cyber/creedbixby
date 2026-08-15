import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, notFound, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const hooks = await db.webhook.findMany({ orderBy: { createdAt: 'desc' } })
  return ok(hooks)
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const url = String(body.url ?? '').trim()
  const event = String(body.event ?? '').trim()
  if (!url || !event) return err('url and event are required', 422)
  const hook = await db.webhook.create({
    data: {
      url, event,
      secret: typeof body.secret === 'string' ? body.secret : null,
      active: body.active !== false,
    },
  })
  await audit({ userId, action: 'create', entity: 'webhook', entityId: hook.id, after: hook })
  return ok(hook)
})

export const DELETE = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const id = url.searchParams.get('id')
  if (!id) return err('id query param required', 422)
  const userId = await getCurrentUserId()
  const before = await db.webhook.findUnique({ where: { id } })
  if (!before) return notFound('Webhook not found')
  await db.webhook.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'webhook', entityId: id, before })
  return ok({ id })
})

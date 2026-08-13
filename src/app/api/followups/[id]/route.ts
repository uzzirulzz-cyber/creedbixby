import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const before = await db.followUp.findUnique({ where: { id } })
  if (!before) return notFound('Follow-up not found')
  const data: Record<string, unknown> = {}
  for (const k of ['title', 'body', 'type', 'status']) if (k in body && typeof body[k] === 'string') data[k] = body[k]
  if ('dueAt' in body && body.dueAt) data.dueAt = new Date(String(body.dueAt))
  if (body.status === 'done') data.completedAt = new Date()
  const after = await db.followUp.update({ where: { id }, data })
  await audit({ userId, action: 'update', entity: 'followup', entityId: id, before, after })
  return ok(after)
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const userId = await getCurrentUserId()
  const before = await db.followUp.findUnique({ where: { id } })
  if (!before) return notFound('Follow-up not found')
  await db.followUp.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'followup', entityId: id, before })
  return ok({ id })
})

import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const before = await db.task.findUnique({ where: { id } })
  if (!before) return notFound('Task not found')
  const data: Record<string, unknown> = {}
  for (const k of ['title', 'body', 'priority', 'status']) if (k in body && typeof body[k] === 'string') data[k] = body[k]
  if ('dueAt' in body) data.dueAt = body.dueAt ? new Date(String(body.dueAt)) : null
  const after = await db.task.update({ where: { id }, data })
  await audit({ userId, action: 'update', entity: 'task', entityId: id, before, after })
  return ok(after)
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const userId = await getCurrentUserId()
  const before = await db.task.findUnique({ where: { id } })
  if (!before) return notFound('Task not found')
  await db.task.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'task', entityId: id, before })
  return ok({ id })
})

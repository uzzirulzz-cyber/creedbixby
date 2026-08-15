import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const before = await db.template.findUnique({ where: { id } })
  if (!before) return notFound('Template not found')
  const data: Record<string, unknown> = {}
  for (const k of ['name', 'category', 'subject', 'body']) if (k in body && typeof body[k] === 'string') data[k] = body[k]
  if ('variables' in body && Array.isArray(body.variables)) data.variables = JSON.stringify(body.variables)
  const after = await db.template.update({ where: { id }, data })
  await audit({ userId, action: 'update', entity: 'template', entityId: id, before, after })
  return ok({ ...after, variables: after.variables ? JSON.parse(after.variables) : [] })
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const userId = await getCurrentUserId()
  const before = await db.template.findUnique({ where: { id } })
  if (!before) return notFound('Template not found')
  await db.template.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'template', entityId: id, before })
  return ok({ id })
})

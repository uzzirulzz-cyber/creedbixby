import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, notFound, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const data: Record<string, unknown> = {}
  if (typeof body.read === 'boolean') data.read = body.read
  const updated = await db.notification.update({ where: { id }, data })
  return ok(updated)
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  await db.notification.delete({ where: { id } })
  return ok({ id })
})

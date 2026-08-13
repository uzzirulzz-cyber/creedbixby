import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, notFound, err, withErrorHandler, parseBody } from '@/lib/api'
import { parseTags } from '@/lib/crm'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const company = await db.company.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      contacts: { select: { id: true, firstName: true, lastName: true, email: true, title: true } },
      leads: { select: { id: true, name: true, stage: true, value: true } },
    },
  })
  if (!company) return notFound('Company not found')
  return ok({ ...company, tags: parseTags(company.tags) })
})

export const PATCH = withErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const before = await db.company.findUnique({ where: { id } })
  if (!before) return notFound('Company not found')
  const data: Record<string, unknown> = {}
  for (const key of ['name', 'website', 'industry', 'size', 'revenue', 'phone', 'address', 'city', 'country', 'description']) {
    if (key in body) data[key] = body[key] === null ? null : String(body[key])
  }
  if ('tags' in body && Array.isArray(body.tags)) data.tags = JSON.stringify(body.tags.filter((x): x is string => typeof x === 'string'))
  const after = await db.company.update({ where: { id }, data })
  await audit({ userId, action: 'update', entity: 'company', entityId: id, before, after })
  return ok({ ...after, tags: parseTags(after.tags) })
})

export const DELETE = withErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const userId = await getCurrentUserId()
  const before = await db.company.findUnique({ where: { id } })
  if (!before) return notFound('Company not found')
  await db.company.delete({ where: { id } })
  await audit({ userId, action: 'delete', entity: 'company', entityId: id, before })
  return ok({ id })
})

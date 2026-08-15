import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const category = url.searchParams.get('category')
  const where: Record<string, unknown> = {}
  if (category && category !== 'all') where.category = category
  const templates = await db.template.findMany({ where, orderBy: { updatedAt: 'desc' } })
  return ok(templates.map((t) => ({ ...t, variables: t.variables ? JSON.parse(t.variables) : [] })))
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const name = String(body.name ?? '').trim()
  const bodyStr = String(body.body ?? '').trim()
  if (!name || !bodyStr) return err('name and body are required', 422)
  const tpl = await db.template.create({
    data: {
      name,
      category: typeof body.category === 'string' ? body.category : 'email',
      subject: body.subject ? String(body.subject) : null,
      body: bodyStr,
      variables: JSON.stringify(Array.isArray(body.variables) ? body.variables : []),
      createdBy: userId,
    },
  })
  await audit({ userId, action: 'create', entity: 'template', entityId: tpl.id, after: tpl })
  return ok({ ...tpl, variables: [] })
})

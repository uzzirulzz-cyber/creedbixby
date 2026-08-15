import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const tasks = await db.task.findMany({
    include: { lead: { select: { id: true, name: true } }, owner: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  return ok(tasks)
})

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<Record<string, unknown>>(req)
  const userId = await getCurrentUserId()
  const title = String(body.title ?? '').trim()
  if (!title) return err('title is required', 422)
  const task = await db.task.create({
    data: {
      title,
      body: body.body ? String(body.body) : null,
      leadId: body.leadId ? String(body.leadId) : null,
      ownerId: userId,
      priority: typeof body.priority === 'string' ? body.priority : 'medium',
      status: typeof body.status === 'string' ? body.status : 'todo',
      dueAt: body.dueAt ? new Date(String(body.dueAt)) : null,
    },
  })
  await audit({ userId, action: 'create', entity: 'task', entityId: task.id, after: task })
  return ok(task)
})

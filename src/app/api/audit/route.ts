import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: Request) => {
  const url = new URL(req.url)
  const limit = Math.min(Number(url.searchParams.get('limit') ?? '50'), 200)
  const logs = await db.auditLog.findMany({
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  return ok(logs.map((l) => ({
    ...l,
    before: l.before ? safeJson(l.before) : null,
    after: l.after ? safeJson(l.after) : null,
  })))
})

function safeJson(s: string) { try { return JSON.parse(s) } catch { return null } }

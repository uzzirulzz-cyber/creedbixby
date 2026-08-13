import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async (req: NextRequest) => {
  const url = new URL(req.url)
  const limit = Math.min(Number(url.searchParams.get('limit') ?? '50'), 200)
  const logs = await db.emailLog.findMany({
    include: { contact: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  return ok(logs)
})

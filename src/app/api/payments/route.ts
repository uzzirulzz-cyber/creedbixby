import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const payments = await db.payment.findMany({
    include: { lead: { select: { id: true, name: true } }, user: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  return ok(payments)
})

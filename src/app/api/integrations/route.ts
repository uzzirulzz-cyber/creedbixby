import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const integrations = await db.integration.findMany({ orderBy: { provider: 'asc' } })
  return ok(integrations.map((i) => ({ ...i, config: i.config ? JSON.parse(i.config) : {} })))
})

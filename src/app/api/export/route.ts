import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// POST /api/export/import  { format: 'csv'|'json', entity: 'leads'|'contacts'|'companies' }
// Returns JSON the client can turn into CSV. We keep server light.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ format?: string; entity?: string }>(req)
  const entity = body.entity ?? 'leads'
  const format = body.format ?? 'csv'
  const userId = await getCurrentUserId()

  let rows: Record<string, unknown>[] = []
  if (entity === 'leads') {
    rows = await db.lead.findMany({ include: { owner: { select: { name: true } } }, take: 500 })
  } else if (entity === 'contacts') {
    rows = await db.contact.findMany({ include: { company: { select: { name: true } } }, take: 500 })
  } else if (entity === 'companies') {
    rows = await db.company.findMany({ take: 500 })
  } else {
    return err('entity must be one of leads|contacts|companies', 422)
  }

  if (format === 'json') return ok({ rows })

  // CSV
  const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
  const escape = (v: unknown) => {
    if (v === null || v === undefined) return ''
    if (v instanceof Date) return v.toISOString()
    if (typeof v === 'object') return JSON.stringify(v)
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape((r as Record<string, unknown>)[h])).join(',')),
  ].join('\n')

  return ok({ csv, count: rows.length, entity, headers })
})

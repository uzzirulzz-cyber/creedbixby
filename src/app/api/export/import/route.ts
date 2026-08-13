import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'

export const dynamic = 'force-dynamic'

// POST /api/export/import { entity: 'leads'|'contacts'|'companies', rows: [...] }
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ entity?: string; rows?: Record<string, unknown>[] }>(req)
  const entity = body.entity ?? 'leads'
  const rows = Array.isArray(body.rows) ? body.rows : []
  if (rows.length === 0) return err('rows must be a non-empty array', 422)
  const userId = await getCurrentUserId()

  let inserted = 0
  if (entity === 'leads') {
    for (const r of rows) {
      try {
        await db.lead.create({
          data: {
            name: String(r.name ?? 'Imported lead'),
            email: r.email ? String(r.email) : null,
            phone: r.phone ? String(r.phone) : null,
            company: r.company ? String(r.company) : null,
            value: typeof r.value === 'number' ? r.value : 0,
            currency: typeof r.currency === 'string' ? r.currency : 'USD',
            stage: typeof r.stage === 'string' ? r.stage : 'new',
            source: typeof r.source === 'string' ? r.source : null,
            ownerId: userId,
          },
        })
        inserted++
      } catch { /* skip bad row */ }
    }
  } else if (entity === 'contacts') {
    for (const r of rows) {
      try {
        await db.contact.create({
          data: {
            firstName: String(r.firstName ?? r.first_name ?? 'Unknown'),
            lastName: String(r.lastName ?? r.last_name ?? ''),
            email: r.email ? String(r.email) : null,
            phone: r.phone ? String(r.phone) : null,
            title: r.title ? String(r.title) : null,
            ownerId: userId,
            source: typeof r.source === 'string' ? r.source : 'import',
          },
        })
        inserted++
      } catch { /* skip */ }
    }
  } else if (entity === 'companies') {
    for (const r of rows) {
      try {
        await db.company.create({
          data: {
            name: String(r.name ?? 'Unknown'),
            website: r.website ? String(r.website) : null,
            industry: r.industry ? String(r.industry) : null,
            size: r.size ? String(r.size) : null,
            city: r.city ? String(r.city) : null,
            country: r.country ? String(r.country) : null,
            ownerId: userId,
          },
        })
        inserted++
      } catch { /* skip */ }
    }
  } else {
    return err('entity must be one of leads|contacts|companies', 422)
  }

  await audit({ userId, action: 'import', entity, entityId: null, after: { count: inserted } })
  return ok({ inserted, total: rows.length })
})

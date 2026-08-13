import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUserId, audit } from '@/lib/session'
import { ok, err, withErrorHandler, parseBody } from '@/lib/api'
import { recordEvent, fireWebhooks } from '@/lib/events'
import { LEAD_SOURCES } from '@/lib/crm'

export const dynamic = 'force-dynamic'

interface GeneratedLead {
  name: string
  email: string
  phone: string
  company: string
  companyName: string
  companyIndustry: string
  companySize: string
  companyRevenue: string
  companyWebsite: string
  companyCity: string
  companyCountry: string
  contactName: string
  contactTitle: string
  value: number
  currency: string
  stage: string
  source: string
  tags: string[]
  notes: string
  aiScore: number
  aiSummary: string
}

// POST /api/leads/generate/import  body: { leads: GeneratedLead[] }
// Bulk-imports AI-generated leads into the CRM.
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await parseBody<{ leads?: GeneratedLead[] }>(req)
  const leads = Array.isArray(body.leads) ? body.leads : []
  if (leads.length === 0) return err('leads must be a non-empty array', 422)

  const userId = await getCurrentUserId()
  const inserted: string[] = []
  const skipped: string[] = []

  // Process each lead — create company + contact + lead atomically
  for (const g of leads) {
    try {
      // Check if lead with same email already exists
      if (g.email) {
        const existing = await db.lead.findFirst({ where: { email: g.email }, select: { id: true } })
        if (existing) {
          skipped.push(g.email)
          continue
        }
      }

      // Find or create the company
      let company = g.companyName ? await db.company.findFirst({ where: { name: g.companyName } }) : null
      if (!company && g.companyName) {
        company = await db.company.create({
          data: {
            name: g.companyName,
            website: g.companyWebsite ?? null,
            industry: g.companyIndustry ?? null,
            size: g.companySize ?? null,
            revenue: g.companyRevenue ?? null,
            city: g.companyCity ?? null,
            country: g.companyCountry ?? null,
            address: null,
            phone: null,
            description: `AI-generated prospect company — ${g.companyIndustry ?? 'unknown'} vertical.`,
            ownerId: userId,
            tags: JSON.stringify(['ai-generated']),
          },
        })
      }

      // Find or create the contact
      let contact = g.email ? await db.contact.findFirst({ where: { email: g.email } }) : null
      if (!contact && g.contactName) {
        const [firstName, ...rest] = g.contactName.split(' ')
        const lastName = rest.join(' ')
        contact = await db.contact.create({
          data: {
            firstName,
            lastName: lastName || '',
            email: g.email || null,
            phone: g.phone || null,
            title: g.contactTitle || null,
            companyId: company?.id ?? null,
            ownerId: userId,
            source: 'ai-generated',
            tags: JSON.stringify(['ai-generated', 'lead-generator']),
          },
        })
      }

      // Create the lead
      const source = LEAD_SOURCES.includes(g.source as typeof LEAD_SOURCES[number] | readonly string as never) ? g.source : 'cold-outreach'
      const lead = await db.lead.create({
        data: {
          name: g.name,
          email: g.email || null,
          phone: g.phone || null,
          company: g.companyName || g.company || null,
          companyId: company?.id ?? null,
          contactId: contact?.id ?? null,
          stage: 'new',
          status: 'new',
          value: g.value || 0,
          currency: g.currency || 'USD',
          probability: 10,
          source,
          ownerId: userId,
          assigneeId: userId,
          expectedCloseDate: new Date(Date.now() + 30 * 86400000),
          tags: JSON.stringify(g.tags ?? ['ai-generated']),
          notes: g.notes ?? null,
          aiScore: g.aiScore ?? null,
          aiSummary: g.aiSummary ?? null,
        },
      })
      inserted.push(lead.id)

      // Fire webhook + analytics for each
      await fireWebhooks('lead.created', lead)
      await recordEvent({ userId, type: 'lead_created', entity: 'lead', entityId: lead.id, value: lead.value, meta: { source: 'ai-lead-generator' } })
    } catch (e) {
      console.warn('[leads/generate/import] failed for one lead:', e instanceof Error ? e.message : '')
      skipped.push(g.email || g.name)
    }
  }

  await audit({ userId, action: 'import', entity: 'lead', after: { inserted: inserted.length, skipped: skipped.length, source: 'ai-lead-generator' } })

  return ok({
    inserted: inserted.length,
    skipped: skipped.length,
    insertedIds: inserted,
    skippedEmails: skipped,
  })
})

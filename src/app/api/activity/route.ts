import { db } from '@/lib/db'
import { getCurrentUserId } from '@/lib/session'
import { ok, withErrorHandler } from '@/lib/api'

export const dynamic = 'force-dynamic'

// GET /api/activity — recent cross-entity activity (last 30)
export const GET = withErrorHandler(async () => {
  const userId = await getCurrentUserId()
  const [leads, payments, followUps, auditLogs] = await Promise.all([
    db.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { owner: { select: { name: true } } } }),
    db.payment.findMany({ where: { status: 'succeeded' }, orderBy: { createdAt: 'desc' }, take: 5, include: { lead: { select: { name: true } } } }),
    db.followUp.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: { lead: { select: { name: true } }, owner: { select: { name: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { user: { select: { name: true, email: true } } } }),
  ])

  const activity = [
    ...leads.map((l) => ({ id: `lead-${l.id}`, type: 'lead' as const, description: `New lead: ${l.name}`, actor: l.owner?.name ?? 'System', at: l.createdAt.toISOString(), meta: { stage: l.stage, value: l.value } })),
    ...payments.map((p) => ({ id: `pay-${p.id}`, type: 'payment' as const, description: `Payment received: ${p.amount} ${p.currency} — ${p.lead?.name ?? ''}`, actor: 'Stripe', at: p.createdAt.toISOString() })),
    ...followUps.map((f) => ({ id: `fu-${f.id}`, type: 'followup' as const, description: `${f.type}: ${f.title}${f.lead ? ' — ' + f.lead.name : ''}`, actor: f.owner?.name ?? 'System', at: f.createdAt.toISOString() })),
    ...auditLogs.map((a) => ({ id: `audit-${a.id}`, type: 'note' as const, description: `${a.action.toUpperCase()} ${a.entity}`, actor: a.user?.name ?? a.user?.email ?? 'System', at: a.createdAt.toISOString() })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 30)

  return ok(activity)
})

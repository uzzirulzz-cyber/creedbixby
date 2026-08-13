import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'
import { formatCurrency } from '@/lib/crm'
import type { DashboardStats, PipelineStageData, TimeSeriesPoint, ActivityItem } from '@/lib/types'

export const dynamic = 'force-dynamic'

export const GET = withErrorHandler(async () => {
  const [leads, wonLeads, lostLeads, campaigns, followUps, payments] = await Promise.all([
    db.lead.findMany({ select: { id: true, stage: true, value: true, currency: true, source: true, createdAt: true, name: true, ownerId: true, status: true } }),
    db.lead.findMany({ where: { stage: 'won' }, select: { value: true, currency: true, createdAt: true, name: true, ownerId: true } }),
    db.lead.findMany({ where: { stage: 'lost' } }),
    db.campaign.findMany({ where: { status: 'active' } }),
    db.followUp.findMany({ where: { status: 'pending' }, include: { lead: { select: { name: true } }, owner: { select: { name: true } } } }),
    db.payment.findMany({ where: { status: 'succeeded' } }),
  ])

  const weekAgo = new Date(Date.now() - 7 * 86400000)
  const newLeadsWeek = leads.filter((l) => new Date(l.createdAt) >= weekAgo).length

  const openStages = ['new', 'contacted', 'qualified', 'proposal', 'negotiation']
  const openDealsValue = leads.filter((l) => openStages.includes(l.stage)).reduce((s, l) => s + l.value, 0)
  const wonDealsValue = wonLeads.reduce((s, l) => s + l.value, 0)
  const conversionRate = leads.length > 0 ? Math.round((wonLeads.length / (wonLeads.length + lostLeads.length || 1)) * 100) : 0
  const avgDealSize = wonLeads.length > 0 ? Math.round(wonDealsValue / wonLeads.length) : 0

  const overdueFollowUps = followUps.filter((f) => new Date(f.dueAt) < new Date()).length

  const stats: DashboardStats = {
    totalLeads: leads.length,
    newLeadsWeek,
    openDealsValue,
    wonDealsValue,
    wonDealsCount: wonLeads.length,
    lostDealsCount: lostLeads.length,
    conversionRate,
    avgDealSize,
    activeCampaigns: campaigns.length,
    pendingFollowUps: followUps.length,
    overdueFollowUps,
  }

  // Pipeline distribution
  const stageMap: Record<string, { count: number; value: number }> = {}
  for (const l of leads) {
    if (!stageMap[l.stage]) stageMap[l.stage] = { count: 0, value: 0 }
    stageMap[l.stage].count++
    stageMap[l.stage].value += l.value
  }
  const stageLabels: Record<string, { label: string; color: string }> = {
    new: { label: 'New', color: '#64748b' },
    contacted: { label: 'Contacted', color: '#0ea5e9' },
    qualified: { label: 'Qualified', color: '#06b6d4' },
    proposal: { label: 'Proposal', color: '#f59e0b' },
    negotiation: { label: 'Negotiation', color: '#f97316' },
    won: { label: 'Won', color: '#10b981' },
    lost: { label: 'Lost', color: '#ef4444' },
  }
  const pipelineDistribution: PipelineStageData[] = Object.entries(stageMap).map(([stage, v]) => ({
    stage, label: stageLabels[stage]?.label ?? stage, color: stageLabels[stage]?.color ?? '#94a3b8', count: v.count, value: v.value,
  }))

  // 30-day time series
  const series: TimeSeriesPoint[] = []
  for (let i = 29; i >= 0; i--) {
    const day = new Date(Date.now() - i * 86400000)
    day.setHours(0, 0, 0, 0)
    const next = new Date(day)
    next.setDate(day.getDate() + 1)
    const dayLeads = leads.filter((l) => { const d = new Date(l.createdAt); return d >= day && d < next })
    const dayWon = wonLeads.filter((l) => { const d = new Date(l.createdAt); return d >= day && d < next })
    series.push({
      date: day.toISOString().slice(0, 10),
      leads: dayLeads.length,
      won: dayWon.length,
      revenue: dayWon.reduce((s, l) => s + l.value, 0),
    })
  }

  // Source breakdown
  const sourceMap: Record<string, number> = {}
  for (const l of leads) sourceMap[l.source ?? 'unknown'] = (sourceMap[l.source ?? 'unknown'] ?? 0) + 1
  const sources = Object.entries(sourceMap).map(([name, count]) => ({ name, count }))

  // Recent activity feed (last 20 events from multiple sources)
  const [recentLeads, recentPayments, recentFollowUps, recentAudit] = await Promise.all([
    db.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { owner: { select: { name: true } } } }),
    db.payment.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { lead: { select: { name: true } } } }),
    db.followUp.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { lead: { select: { name: true } }, owner: { select: { name: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { user: { select: { name: true, email: true } } } }),
  ])

  const activity: ActivityItem[] = [
    ...recentLeads.map((l) => ({ id: `lead-${l.id}`, type: 'lead' as const, description: `New lead: ${l.name}`, actor: l.owner?.name ?? 'System', at: l.createdAt.toISOString(), meta: { stage: l.stage, value: l.value } })),
    ...recentPayments.map((p) => ({ id: `pay-${p.id}`, type: 'payment' as const, description: `Payment received: ${formatCurrency(p.amount, p.currency)} — ${p.lead?.name ?? 'Unknown'}`, actor: 'Stripe', at: p.createdAt.toISOString() })),
    ...recentFollowUps.map((f) => ({ id: `fu-${f.id}`, type: 'followup' as const, description: `${f.type}: ${f.title}${f.lead ? ' — ' + f.lead.name : ''}`, actor: f.owner?.name ?? 'System', at: f.createdAt.toISOString() })),
    ...recentAudit.map((a) => ({ id: `audit-${a.id}`, type: 'note' as const, description: `${a.action.toUpperCase()} ${a.entity}`, actor: a.user?.name ?? a.user?.email ?? 'System', at: a.createdAt.toISOString() })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 20)

  // Revenue total
  const totalRevenue = payments.reduce((s, p) => s + p.amount, 0)

  return ok({ stats, pipelineDistribution, series, sources, activity, totalRevenue })
})

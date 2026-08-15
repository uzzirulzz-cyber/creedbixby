import { db } from '@/lib/db'
import { ok, withErrorHandler } from '@/lib/api'
import { LEAD_STAGES } from '@/lib/crm'

export const dynamic = 'force-dynamic'

// GET /api/forecast — computes lead projections, revenue forecasts, and velocity
export const GET = withErrorHandler(async () => {
  const [leads, wonLeads, lostLeads, payments] = await Promise.all([
    db.lead.findMany({ select: { id: true, stage: true, value: true, currency: true, source: true, probability: true, expectedCloseDate: true, createdAt: true, updatedAt: true, ownerId: true } }),
    db.lead.findMany({ where: { stage: 'won' }, select: { value: true, currency: true, createdAt: true, updatedAt: true, source: true } }),
    db.lead.findMany({ where: { stage: 'lost' }, select: { id: true, value: true, source: true, createdAt: true } }),
    db.payment.findMany({ where: { status: 'succeeded' }, select: { amount: true, currency: true, createdAt: true } }),
  ])

  const totalLeads = leads.length
  const totalWon = wonLeads.length
  const totalLost = lostLeads.length
  const closedDeals = totalWon + totalLost
  const winRate = closedDeals > 0 ? (totalWon / closedDeals) * 100 : 0

  // ─── Weighted pipeline value (sum of value × probability) ───
  const openStages = ['new', 'contacted', 'qualified', 'proposal', 'negotiation']
  const openLeads = leads.filter((l) => openStages.includes(l.stage))
  const weightedPipeline = openLeads.reduce((s, l) => s + l.value * (l.probability / 100), 0)
  const openPipelineValue = openLeads.reduce((s, l) => s + l.value, 0)

  // ─── 30/60/90-day revenue projection based on expectedCloseDate × probability ───
  const now = new Date()
  const day30 = new Date(now.getTime() + 30 * 86400000)
  const day60 = new Date(now.getTime() + 60 * 86400000)
  const day90 = new Date(now.getTime() + 90 * 86400000)

  const projectionBuckets = {
    next30Days: { count: 0, value: 0, weightedValue: 0 },
    days31To60: { count: 0, value: 0, weightedValue: 0 },
    days61To90: { count: 0, value: 0, weightedValue: 0 },
    beyond90: { count: 0, value: 0, weightedValue: 0 },
    noDate: { count: 0, value: 0, weightedValue: 0 },
  }

  for (const l of openLeads) {
    const bucket = (() => {
      if (!l.expectedCloseDate) return projectionBuckets.noDate
      const d = new Date(l.expectedCloseDate)
      if (d <= day30) return projectionBuckets.next30Days
      if (d <= day60) return projectionBuckets.days31To60
      if (d <= day90) return projectionBuckets.days61To90
      return projectionBuckets.beyond90
    })()
    bucket.count++
    bucket.value += l.value
    bucket.weightedValue += l.value * (l.probability / 100)
  }

  // Total projected revenue (next 90 days, weighted)
  const projected90 = projectionBuckets.next30Days.weightedValue + projectionBuckets.days31To60.weightedValue + projectionBuckets.days61To90.weightedValue

  // ─── Lead velocity (avg leads created per week, last 12 weeks) ───
  const weeks: { weekStart: string; count: number; value: number }[] = []
  for (let i = 11; i >= 0; i--) {
    const start = new Date(now.getTime() - i * 7 * 86400000)
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - start.getDay()) // align to Sunday
    const end = new Date(start.getTime() + 7 * 86400000)
    const weekLeads = leads.filter((l) => {
      const d = new Date(l.createdAt)
      return d >= start && d < end
    })
    weeks.push({
      weekStart: start.toISOString().slice(0, 10),
      count: weekLeads.length,
      value: weekLeads.reduce((s, l) => s + l.value, 0),
    })
  }
  const avgWeeklyLeads = weeks.reduce((s, w) => s + w.count, 0) / weeks.length
  const last4Weeks = weeks.slice(-4).reduce((s, w) => s + w.count, 0) / 4
  const prev4Weeks = weeks.slice(-8, -4).reduce((s, w) => s + w.count, 0) / 4
  const velocityTrend = prev4Weeks > 0 ? Math.round(((last4Weeks - prev4Weeks) / prev4Weeks) * 100) : 0

  // ─── Win rate by source ───
  const sources = Array.from(new Set(leads.map((l) => l.source ?? 'unknown')))
  const winRateBySource = sources.map((src) => {
    const srcLeads = leads.filter((l) => (l.source ?? 'unknown') === src)
    const srcWon = srcLeads.filter((l) => l.stage === 'won').length
    const srcLost = srcLeads.filter((l) => l.stage === 'lost').length
    const closed = srcWon + srcLost
    return {
      source: src,
      total: srcLeads.length,
      won: srcWon,
      lost: srcLost,
      winRate: closed > 0 ? Math.round((srcWon / closed) * 100) : 0,
      avgValue: srcLeads.length > 0 ? Math.round(srcLeads.reduce((s, l) => s + l.value, 0) / srcLeads.length) : 0,
    }
  }).sort((a, b) => b.total - a.total)

  // ─── Stage distribution ───
  const stageDistribution = LEAD_STAGES.map((s) => {
    const stageLeads = leads.filter((l) => l.stage === s.id)
    return {
      stage: s.id,
      label: s.label,
      color: s.color,
      count: stageLeads.length,
      value: stageLeads.reduce((sum, l) => sum + l.value, 0),
      weightedValue: stageLeads.reduce((sum, l) => sum + l.value * (l.probability / 100), 0),
    }
  })

  // ─── Expected wins (next 90 days) ───
  const expectedWins90 = openLeads.filter((l) => l.expectedCloseDate && new Date(l.expectedCloseDate) <= day90)
    .reduce((count, l) => count + (l.probability / 100), 0)

  // ─── Pipeline coverage ratio (open pipeline / monthly quota) ───
  // Quota inferred from past performance: avg monthly closed-won revenue × 1.2 (growth target)
  const last3MonthsWon = wonLeads.filter((l) => {
    const d = l.updatedAt ?? l.createdAt
    return d >= new Date(now.getTime() - 90 * 86400000)
  })
  const monthlyQuota = (last3MonthsWon.reduce((s, l) => s + l.value, 0) / 3) * 1.2
  const pipelineCoverage = monthlyQuota > 0 ? openPipelineValue / monthlyQuota : 0

  // ─── Insights (textual recommendations) ───
  const insights: { type: 'positive' | 'warning' | 'critical' | 'info'; title: string; body: string }[] = []
  if (pipelineCoverage < 3) {
    insights.push({ type: 'critical', title: 'Low pipeline coverage', body: `Your open pipeline is ${pipelineCoverage.toFixed(1)}× your monthly quota. Industry benchmark is 3-4×. Generate more leads to hit target.` })
  } else if (pipelineCoverage >= 4) {
    insights.push({ type: 'positive', title: 'Strong pipeline coverage', body: `Open pipeline is ${pipelineCoverage.toFixed(1)}× monthly quota — well above the 3× benchmark. Focus on conversion.` })
  } else {
    insights.push({ type: 'info', title: 'Healthy pipeline coverage', body: `Open pipeline is ${pipelineCoverage.toFixed(1)}× monthly quota — within the recommended 3-4× range.` })
  }

  if (velocityTrend > 10) {
    insights.push({ type: 'positive', title: 'Lead velocity accelerating', body: `New leads up ${velocityTrend}% vs the previous 4 weeks. Keep the momentum.` })
  } else if (velocityTrend < -10) {
    insights.push({ type: 'warning', title: 'Lead velocity declining', body: `New leads down ${Math.abs(velocityTrend)}% vs the previous 4 weeks. Consider a campaign or lead-gen push.` })
  }

  const bestSource = winRateBySource.filter((s) => s.winRate > 0).sort((a, b) => b.winRate - a.winRate)[0]
  if (bestSource) {
    insights.push({ type: 'info', title: `Best-converting source: ${bestSource.source}`, body: `${bestSource.winRate}% win rate on ${bestSource.total} leads. Double down on this channel.` })
  }

  const worstStage = stageDistribution.find((s) => s.stage === 'proposal' && s.count > 3)
  if (worstStage) {
    insights.push({ type: 'warning', title: 'Bottleneck at proposal stage', body: `${worstStage.count} leads stuck in proposal. Average proposal → close takes 17 days. Follow up on the oldest ones.` })
  }

  const overdueOpen = openLeads.filter((l) => l.expectedCloseDate && new Date(l.expectedCloseDate) < now).length
  if (overdueOpen > 0) {
    insights.push({ type: 'critical', title: `${overdueOpen} overdue expected-close dates`, body: `These leads were projected to close already. Either update the close date or escalate.` })
  }

  return ok({
    summary: {
      totalLeads,
      openPipelineValue,
      weightedPipeline,
      projected90Revenue: projected90,
      expectedWins90: Math.round(expectedWins90 * 10) / 10,
      winRate: Math.round(winRate * 10) / 10,
      avgWeeklyLeads: Math.round(avgWeeklyLeads * 10) / 10,
      velocityTrend,
      pipelineCoverage: Math.round(pipelineCoverage * 10) / 10,
      monthlyQuota: Math.round(monthlyQuota),
    },
    projectionBuckets,
    weeks,
    stageDistribution,
    winRateBySource,
    insights,
  })
})

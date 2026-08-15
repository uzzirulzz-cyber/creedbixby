'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { TrendingUp, TrendingDown, Target, DollarSign, Trophy, Activity, Sparkles } from 'lucide-react'
import { formatCurrency, formatRelative } from '@/lib/crm'
import { Button } from '@/components/ui/button'
import { useRouter } from '@/components/router'
import type { DashboardStats, PipelineStageData, TimeSeriesPoint, ActivityItem } from '@/lib/types'
import { PipelineChart, TrendChart, SourceChart } from '@/components/common/charts'
import { AdBanner, AdSquare } from '@/components/adsense-ad'

interface DashboardData {
  stats: DashboardStats
  pipelineDistribution: PipelineStageData[]
  series: TimeSeriesPoint[]
  sources: { name: string; count: number }[]
  activity: ActivityItem[]
  totalRevenue: number
}

export function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { navigate } = useRouter()

  useEffect(() => {
    api<DashboardData>('/api/dashboard').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="p-6 text-destructive">Failed to load: {error}</div>
  if (!data) return <DashboardSkeleton />

  const { stats } = data

  const kpis = [
    { label: 'Total leads', value: stats.totalLeads.toString(), delta: `+${stats.newLeadsWeek} this week`, icon: Target, tint: 'stat-tint-blue', iconColor: 'text-blue-500', trend: '+12.5%' },
    { label: 'Open pipeline', value: formatCurrency(stats.openDealsValue), delta: `${stats.pendingFollowUps} pending follow-ups`, icon: Activity, tint: 'stat-tint-amber', iconColor: 'text-amber-500', trend: '+8.2%' },
    { label: 'Won revenue', value: formatCurrency(stats.wonDealsValue), delta: `${stats.wonDealsCount} deals won`, icon: Trophy, tint: 'stat-tint-green', iconColor: 'text-emerald-500', trend: '+15.3%' },
    { label: 'Conversion rate', value: `${stats.conversionRate}%`, delta: `avg ${formatCurrency(stats.avgDealSize)}/deal`, icon: TrendingUp, tint: 'stat-tint-violet', iconColor: 'text-violet-500', trend: stats.conversionRate >= 30 ? '+2.1%' : '-0.8%' },
  ]

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-xl border bg-gradient-to-br from-card via-card to-primary/5 p-6 md:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 h-32 w-32 bg-primary/10 blur-3xl rounded-full -translate-y-1/3 translate-x-1/3" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-2">
              <Sparkles className="h-3 w-3 text-primary" /> Welcome back
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Your sales command center</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {stats.totalLeads} leads · {stats.activeCampaigns} active campaigns · {stats.overdueFollowUps} overdue follow-ups
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate('leads')} variant="default">View leads</Button>
            <Button onClick={() => navigate('ai')} variant="outline" className="gap-1.5"><Sparkles className="h-4 w-4" /> Ask AI</Button>
          </div>
        </div>
      </div>

      {/* AdSense banner ad */}
      <AdBanner className="rounded-lg overflow-hidden border bg-card" />

      {/* KPIs — ByeWind style colored tint cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon
          const isPositive = k.trend.startsWith('+')
          return (
            <Card key={k.label} className={`p-5 border-0 ${k.tint} relative overflow-hidden`}>
              <div className="flex items-start justify-between mb-3">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{k.label}</div>
                <div className={`rounded-lg p-1.5 bg-white/60 dark:bg-white/5 ${k.iconColor}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold tracking-tight text-foreground mb-1">{k.value}</div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`flex items-center gap-0.5 font-medium ${isPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                  {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {k.trend}
                </span>
                <span className="text-muted-foreground">{k.delta}</span>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Pipeline trend</h3>
              <p className="text-xs text-muted-foreground">Leads + won revenue · last 30 days</p>
            </div>
          </div>
          <TrendChart data={data.series} />
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Lead sources</h3>
              <p className="text-xs text-muted-foreground">Acquisition breakdown</p>
            </div>
          </div>
          <SourceChart data={data.sources} />
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Pipeline by stage</h3>
              <p className="text-xs text-muted-foreground">Lead distribution and value</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('pipeline')}>Open pipeline →</Button>
          </div>
          <PipelineChart data={data.pipelineDistribution} />
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Recent activity</h3>
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {data.activity.slice(0, 8).map((a) => (
              <div key={a.id} className="flex items-start gap-3 text-sm">
                <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                <div className="min-w-0 flex-1">
                  <div className="truncate">{a.description}</div>
                  <div className="text-xs text-muted-foreground">{a.actor} · {formatRelative(a.at)}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* AdSense square ad */}
        <AdSquare className="rounded-lg overflow-hidden border bg-card" />
      </div>

      {/* Total revenue banner */}
      <Card className="p-5 flex items-center justify-between bg-gradient-to-r from-emerald-500/5 to-transparent border-emerald-500/20">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-emerald-500/15 text-emerald-500 p-2"><DollarSign className="h-5 w-5" /></div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Lifetime revenue collected</div>
            <div className="text-xl font-bold">{formatCurrency(data.totalRevenue)}</div>
          </div>
        </div>
        <Button variant="outline" onClick={() => navigate('payments')}>View payments</Button>
      </Card>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}

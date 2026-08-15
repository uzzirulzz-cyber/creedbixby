'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { PipelineStageData, TimeSeriesPoint } from '@/lib/types'
import { PipelineChart, TrendChart, SourceChart } from '@/components/common/charts'
import { formatCurrency } from '@/lib/crm'
import { Sparkles, TrendingUp, Users, Trophy, Target } from 'lucide-react'

interface AnalyticsData {
  stats: {
    totalLeads: number; newLeadsWeek: number; openDealsValue: number; wonDealsValue: number;
    wonDealsCount: number; lostDealsCount: number; conversionRate: number; avgDealSize: number;
    activeCampaigns: number; pendingFollowUps: number; overdueFollowUps: number;
  }
  pipelineDistribution: PipelineStageData[]
  series: TimeSeriesPoint[]
  sources: { name: string; count: number }[]
  totalRevenue: number
}

export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  useEffect(() => { api<AnalyticsData>('/api/dashboard').then(setData) }, [])
  if (!data) return <Skeleton className="h-96" />
  const { stats } = data

  const funnel = data.pipelineDistribution.filter(s => !['won', 'lost'].includes(s.stage))
  const totalFunnel = funnel.reduce((s, d) => s + d.count, 0) || 1

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Performance insights across pipeline, revenue, and acquisition</p>
      </div>

      <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
        <Metric label="Total leads" value={stats.totalLeads} delta={`+${stats.newLeadsWeek}/wk`} icon={Target} />
        <Metric label="Conversion rate" value={`${stats.conversionRate}%`} delta={`${stats.wonDealsCount} won / ${stats.lostDealsCount} lost`} icon={TrendingUp} />
        <Metric label="Avg deal size" value={formatCurrency(stats.avgDealSize)} delta={`of ${formatCurrency(stats.openDealsValue)} open`} icon={Trophy} />
        <Metric label="Total revenue" value={formatCurrency(data.totalRevenue)} delta={`${stats.wonDealsCount} closed deals`} icon={Sparkles} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold mb-1">Leads & Revenue trend</h3>
          <p className="text-xs text-muted-foreground mb-3">Last 30 days</p>
          <TrendChart data={data.series} />
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-1">Lead sources</h3>
          <p className="text-xs text-muted-foreground mb-3">Where leads come from</p>
          <SourceChart data={data.sources} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-semibold mb-1">Pipeline by stage</h3>
          <p className="text-xs text-muted-foreground mb-3">Lead + value distribution</p>
          <PipelineChart data={data.pipelineDistribution} />
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-1">Conversion funnel</h3>
          <p className="text-xs text-muted-foreground mb-3">Drop-off between stages</p>
          <div className="space-y-2">
            {funnel.map((s, i) => {
              const prevCount = i === 0 ? s.count : funnel[i - 1].count || 1
              const drop = i === 0 ? 100 : Math.round((s.count / prevCount) * 100)
              return (
                <div key={s.stage}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} /> {s.label}</span>
                    <span className="text-muted-foreground">{s.count} ({Math.round((s.count / totalFunnel) * 100)}%) {i > 0 && `· ${drop}% conv`}</span>
                  </div>
                  <div className="h-3 rounded bg-muted/40 overflow-hidden">
                    <div className="h-full" style={{ width: `${(s.count / totalFunnel) * 100}%`, backgroundColor: s.color }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}

function Metric({ label, value, delta, icon: Icon }: { label: string; value: string | number; delta: string; icon: typeof Target }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between mb-2">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="text-xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{delta}</div>
    </Card>
  )
}

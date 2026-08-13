'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TrendingUp, TrendingDown, Target, DollarSign, Trophy, Activity, AlertCircle, Info, AlertTriangle, Sparkles, Calendar } from 'lucide-react'
import { formatCurrency, formatRelative } from '@/lib/crm'
import { useRouter } from '@/components/router'

interface ForecastData {
  summary: {
    totalLeads: number
    openPipelineValue: number
    weightedPipeline: number
    projected90Revenue: number
    expectedWins90: number
    winRate: number
    avgWeeklyLeads: number
    velocityTrend: number
    pipelineCoverage: number
    monthlyQuota: number
  }
  projectionBuckets: {
    next30Days: { count: number; value: number; weightedValue: number }
    days31To60: { count: number; value: number; weightedValue: number }
    days61To90: { count: number; value: number; weightedValue: number }
    beyond90: { count: number; value: number; weightedValue: number }
    noDate: { count: number; value: number; weightedValue: number }
  }
  weeks: { weekStart: string; count: number; value: number }[]
  stageDistribution: { stage: string; label: string; color: string; count: number; value: number; weightedValue: number }[]
  winRateBySource: { source: string; total: number; won: number; lost: number; winRate: number; avgValue: number }[]
  insights: { type: 'positive' | 'warning' | 'critical' | 'info'; title: string; body: string }[]
}

export function ForecastView() {
  const [data, setData] = useState<ForecastData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { navigate } = useRouter()

  useEffect(() => {
    api<ForecastData>('/api/forecast').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="p-6 text-destructive">Failed to load forecast: {error}</div>
  if (!data) return <ForecastSkeleton />

  const { summary } = data
  const kpis = [
    { label: 'Weighted pipeline', value: formatCurrency(summary.weightedPipeline), delta: `${formatCurrency(summary.openPipelineValue)} raw value`, icon: DollarSign, color: 'text-amber-500' },
    { label: '90-day revenue projection', value: formatCurrency(summary.projected90Revenue), delta: `${summary.expectedWins90} expected wins`, icon: TrendingUp, color: 'text-emerald-500' },
    { label: 'Win rate', value: `${summary.winRate}%`, delta: `${summary.totalLeads} total leads`, icon: Trophy, color: 'text-violet-500' },
    { label: 'Pipeline coverage', value: `${summary.pipelineCoverage}×`, delta: `quota: ${formatCurrency(summary.monthlyQuota)}/mo`, icon: Target, color: summary.pipelineCoverage < 3 ? 'text-rose-500' : 'text-sky-500' },
  ]

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-xl border bg-gradient-to-br from-card via-card to-primary/5 p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 h-32 w-32 bg-primary/10 blur-3xl rounded-full -translate-y-1/3 translate-x-1/3" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary mb-2">
              <Sparkles className="h-3 w-3" /> AI-powered
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Lead Projection & Forecast</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Weighted pipeline · 90-day revenue forecast · velocity trends · coverage analysis
            </p>
          </div>
          <Button onClick={() => navigate('lead-generator')} variant="outline" className="gap-1.5">
            <Sparkles className="h-4 w-4" /> Generate more leads
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <Card key={k.label} className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">{k.label}</div>
                  <div className="text-2xl font-bold">{k.value}</div>
                  <div className="text-xs text-muted-foreground">{k.delta}</div>
                </div>
                <div className={`rounded-lg p-2 bg-muted/60 ${k.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Insights */}
      {data.insights.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">AI insights</h3>
          {data.insights.map((ins, i) => {
            const Icon = ins.type === 'positive' ? TrendingUp : ins.type === 'warning' ? AlertTriangle : ins.type === 'critical' ? AlertCircle : Info
            const color = ins.type === 'positive' ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30' :
              ins.type === 'warning' ? 'text-amber-500 bg-amber-500/10 border-amber-500/30' :
              ins.type === 'critical' ? 'text-rose-500 bg-rose-500/10 border-rose-500/30' :
              'text-sky-500 bg-sky-500/10 border-sky-500/30'
            return (
              <Card key={i} className={`p-4 border ${color}`}>
                <div className="flex items-start gap-3">
                  <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-medium text-sm">{ins.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{ins.body}</div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* 90-day revenue projection buckets */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold">90-day revenue projection</h3>
            <p className="text-xs text-muted-foreground">Based on expected close dates × stage probability</p>
          </div>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <ProjBucket label="Next 30 days" data={data.projectionBuckets.next30Days} highlight />
          <ProjBucket label="Days 31-60" data={data.projectionBuckets.days31To60} />
          <ProjBucket label="Days 61-90" data={data.projectionBuckets.days61To90} />
          <ProjBucket label="Beyond 90 days" data={data.projectionBuckets.beyond90} muted />
          <ProjBucket label="No close date" data={data.projectionBuckets.noDate} muted />
        </div>
        <div className="mt-4 pt-4 border-t flex items-center justify-between">
          <div className="text-sm text-muted-foreground">Total weighted projection (next 90 days)</div>
          <div className="text-xl font-bold text-emerald-500">{formatCurrency(summary.projected90Revenue)}</div>
        </div>
      </Card>

      {/* Lead velocity chart */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold">Lead velocity</h3>
            <p className="text-xs text-muted-foreground">
              {summary.avgWeeklyLeads} avg leads/week ·{' '}
              {summary.velocityTrend >= 0 ? '+' : ''}{summary.velocityTrend}% trend (last 4 vs prev 4 weeks)
            </p>
          </div>
          <Activity className={`h-4 w-4 ${summary.velocityTrend >= 0 ? 'text-emerald-500' : 'text-rose-500'}`} />
        </div>
        <VelocityChart weeks={data.weeks} />
      </Card>

      {/* Stage + source analysis */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-semibold mb-1">Pipeline by stage</h3>
          <p className="text-xs text-muted-foreground mb-3">Raw vs weighted value per stage</p>
          <div className="space-y-2">
            {data.stageDistribution.map((s) => {
              const maxVal = Math.max(...data.stageDistribution.map((x) => x.value), 1)
              return (
                <div key={s.stage}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${s.color}`} />
                      {s.label}
                    </span>
                    <span className="text-muted-foreground">
                      {s.count} leads · {formatCurrency(s.value)} → <span className="text-emerald-500 font-medium">{formatCurrency(s.weightedValue)}</span>
                    </span>
                  </div>
                  <div className="flex gap-1 h-2 rounded bg-muted/40 overflow-hidden">
                    <div style={{ width: `${(s.value / maxVal) * 100}%`, backgroundColor: s.color.replace('bg-', '') === 'slate-500' ? '#64748b' : s.color.includes('sky') ? '#0ea5e9' : s.color.includes('cyan') ? '#06b6d4' : s.color.includes('amber') ? '#f59e0b' : s.color.includes('orange') ? '#f97316' : s.color.includes('emerald') ? '#10b981' : s.color.includes('rose') ? '#ef4444' : '#94a3b8' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold mb-1">Win rate by source</h3>
          <p className="text-xs text-muted-foreground mb-3">Which channels convert best</p>
          <div className="space-y-2">
            {data.winRateBySource.slice(0, 7).map((s) => (
              <div key={s.source} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <span className="capitalize">{s.source}</span>
                  <Badge variant="outline" className="text-xs">{s.total}</Badge>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-muted-foreground">{formatCurrency(s.avgValue)}</span>
                  <span className="text-emerald-500">{s.won}W</span>
                  <span className="text-rose-500">{s.lost}L</span>
                  <span className={`font-bold w-12 text-right ${s.winRate >= 50 ? 'text-emerald-500' : s.winRate >= 30 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                    {s.winRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function ProjBucket({ label, data, highlight, muted }: { label: string; data: { count: number; value: number; weightedValue: number }; highlight?: boolean; muted?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${highlight ? 'border-primary/40 bg-primary/5' : muted ? 'border-muted/40 bg-muted/20' : ''}`}>
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      <div className={`text-lg font-bold ${muted ? 'text-muted-foreground' : ''}`}>{formatCurrency(data.weightedValue)}</div>
      <div className="text-xs text-muted-foreground">{data.count} leads</div>
      <div className="text-[10px] text-muted-foreground/70 mt-1">raw: {formatCurrency(data.value)}</div>
    </div>
  )
}

function VelocityChart({ weeks }: { weeks: { weekStart: string; count: number; value: number }[] }) {
  const maxCount = Math.max(...weeks.map((w) => w.count), 1)
  const w = 700, h = 180, pad = { l: 25, r: 10, t: 10, b: 24 }
  const innerW = w - pad.l - pad.r
  const innerH = h - pad.t - pad.b
  const step = innerW / Math.max(weeks.length - 1, 1)

  const path = weeks.map((w, i) => `${i === 0 ? 'M' : 'L'} ${pad.l + i * step} ${pad.t + innerH - (w.count / maxCount) * innerH}`).join(' ')

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        <defs>
          <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <line key={p} x1={pad.l} y1={pad.t + innerH * p} x2={pad.l + innerW} y2={pad.t + innerH * p} stroke="var(--border)" strokeDasharray="2 4" />
        ))}
        <path d={`${path} L ${pad.l + (weeks.length - 1) * step} ${pad.t + innerH} L ${pad.l} ${pad.t + innerH} Z`} fill="url(#velGrad)" />
        <path d={path} stroke="var(--chart-1)" strokeWidth="2" fill="none" />
        {weeks.map((w, i) => (
          <g key={i}>
            <circle cx={pad.l + i * step} cy={pad.t + innerH - (w.count / maxCount) * innerH} r="3" fill="var(--chart-1)" />
            {(i === weeks.length - 1 || i % 2 === 0) && (
              <text x={pad.l + i * step} y={h - 6} fontSize="9" fill="var(--muted-foreground)" textAnchor="middle">
                {w.weekStart.slice(5)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="text-xs text-muted-foreground mt-2">Leads created per week · last 12 weeks</div>
    </div>
  )
}

function ForecastSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
      <Skeleton className="h-64 rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}

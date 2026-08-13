'use client'
// Lightweight inline SVG charts (no extra deps).
import type { PipelineStageData, TimeSeriesPoint } from '@/lib/types'
import { formatCurrency } from '@/lib/crm'

export function PipelineChart({ data }: { data: PipelineStageData[] }) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1
  return (
    <div className="space-y-3">
      <div className="flex h-2 rounded-full overflow-hidden bg-muted/60">
        {data.map((d) => (
          <div
            key={d.stage}
            className="h-full transition-all"
            style={{ width: `${(d.count / total) * 100}%`, backgroundColor: d.color }}
            title={`${d.label}: ${d.count}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {data.map((d) => (
          <div key={d.stage} className="rounded-lg bg-muted/40 p-2.5 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">{d.label}</span>
            </div>
            <div className="text-lg font-bold tracking-tight">{d.count}</div>
            <div className="text-[10px] text-muted-foreground">{formatCurrency(d.value, 'USD')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TrendChart({ data }: { data: TimeSeriesPoint[] }) {
  const maxLeads = Math.max(...data.map((d) => d.leads), 1)
  const maxRev = Math.max(...data.map((d) => d.revenue), 1)
  const w = 700
  const h = 220
  const pad = { l: 30, r: 10, t: 10, b: 24 }
  const innerW = w - pad.l - pad.r
  const innerH = h - pad.t - pad.b
  const step = innerW / Math.max(data.length - 1, 1)

  const leadsPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${pad.l + i * step} ${pad.t + innerH - (d.leads / maxLeads) * innerH}`).join(' ')
  const revPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${pad.l + i * step} ${pad.t + innerH - (d.revenue / maxRev) * innerH}`).join(' ')

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" preserveAspectRatio="none">
        <defs>
          <linearGradient id="leadsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-2)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--chart-2)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <line key={p} x1={pad.l} y1={pad.t + innerH * p} x2={pad.l + innerW} y2={pad.t + innerH * p} stroke="var(--border)" strokeDasharray="2 4" />
        ))}
        {/* revenue area */}
        <path d={`${revPath} L ${pad.l + (data.length - 1) * step} ${pad.t + innerH} L ${pad.l} ${pad.t + innerH} Z`} fill="url(#revGrad)" />
        <path d={revPath} stroke="var(--chart-2)" strokeWidth="2" fill="none" />
        {/* leads area */}
        <path d={`${leadsPath} L ${pad.l + (data.length - 1) * step} ${pad.t + innerH} L ${pad.l} ${pad.t + innerH} Z`} fill="url(#leadsGrad)" />
        <path d={leadsPath} stroke="var(--chart-1)" strokeWidth="2" fill="none" />
        {/* x-axis labels */}
        {data.filter((_, i) => i % 5 === 0 || i === data.length - 1).map((d, i, arr) => {
          const idx = i * 5 + (i === arr.length - 1 ? data.length - 1 - i * 5 : 0)
          return (
            <text key={idx} x={pad.l + idx * step} y={h - 6} fontSize="10" fill="var(--muted-foreground)" textAnchor="middle">
              {d.date.slice(5)}
            </text>
          )
        })}
      </svg>
      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--chart-1)' }} /> New leads</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--chart-2)' }} /> Revenue</span>
      </div>
    </div>
  )
}

export function SourceChart({ data }: { data: { name: string; count: number }[] }) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1
  // ByeWind chart palette: blue, emerald, indigo, amber, red, sky, violet
  const colors = ['#3B82F6', '#10B981', '#6366F1', '#F59E0B', '#EF4444', '#7DD3FC', '#A78BFA']
  return (
    <div className="space-y-3">
      <div className="flex h-2 rounded-full overflow-hidden bg-muted/60">
        {data.map((d, i) => {
          const w = (d.count / total) * 100
          return <div key={d.name} style={{ width: `${w}%`, backgroundColor: colors[i % colors.length] }} />
        })}
      </div>
      <div className="space-y-1.5">
        {data.sort((a, b) => b.count - a.count).map((d, i) => (
          <div key={d.name} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
              <span className="capitalize">{d.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">{d.count}</span>
              <span className="text-xs text-muted-foreground">{Math.round((d.count / total) * 100)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

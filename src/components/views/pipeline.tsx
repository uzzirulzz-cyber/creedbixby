'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/crm'
import type { PipelineStageData } from '@/lib/types'
import { useRouter } from '@/components/router'
import { ChevronRight } from 'lucide-react'

export function PipelineView() {
  const [stages, setStages] = useState<PipelineStageData[] | null>(null)
  const { navigate } = useRouter()
  useEffect(() => {
    api<PipelineStageData[]>('/api/pipeline').then(setStages).catch(() => setStages([]))
  }, [])
  if (!stages) return <Skeleton className="h-96 w-full rounded-xl" />

  const totalValue = stages.reduce((s, st) => s + st.value, 0)
  const totalCount = stages.reduce((s, st) => s + st.count, 0)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Sales pipeline</h1>
        <p className="text-sm text-muted-foreground">{totalCount} leads · {formatCurrency(totalValue)} total value</p>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3">
        {stages.map((s) => (
          <div key={s.stage} className="w-72 shrink-0">
            <div className="rounded-lg border bg-card overflow-hidden">
              <div className="p-3 border-b bg-muted/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                  <span className="font-medium text-sm">{s.label}</span>
                </div>
                <span className="text-xs text-muted-foreground">{s.count}</span>
              </div>
              <div className="p-2 text-xs text-muted-foreground border-b bg-muted/10">
                {formatCurrency(s.value)}
              </div>
              <div className="max-h-96 overflow-y-auto divide-y">
                {s.items.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground">No leads</div>
                ) : s.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigate('leads', { detailId: item.id })}
                    className="w-full p-3 text-left hover:bg-muted/40 transition-colors block"
                  >
                    <div className="text-sm font-medium truncate">{item.name}</div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-muted-foreground">{formatCurrency(item.value, item.currency)}</span>
                      <ChevronRight className="h-3 w-3 text-muted-foreground" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

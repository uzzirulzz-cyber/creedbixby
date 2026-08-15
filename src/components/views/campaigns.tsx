'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { Plus, Megaphone, DollarSign } from 'lucide-react'
import { formatCurrency, formatRelative } from '@/lib/crm'
import { useToast } from '@/hooks/use-toast'
import type { Campaign } from '@/lib/types'

export function CampaignsView() {
  const [items, setItems] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    api<Campaign[]>('/api/campaigns').then(setItems).catch((e) => {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    }).finally(() => setLoading(false))
  }, [])

  const statusColor: Record<string, string> = {
    draft: 'bg-slate-500', active: 'bg-emerald-500', paused: 'bg-amber-500', completed: 'bg-sky-500', archived: 'bg-muted-foreground'
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-sm text-muted-foreground">{items.length} total · {items.filter(c => c.status === 'active').length} active</p>
        </div>
        <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> New campaign</Button>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => {
            const spentPct = c.budget ? Math.min((c.spent / c.budget) * 100, 100) : 0
            return (
              <Card key={c.id} className="p-4 hover:bg-muted/40 transition-colors">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.description}</div>
                  </div>
                  <Badge className={`text-white ${statusColor[c.status]}`}>{c.status}</Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                  <Megaphone className="h-3 w-3" /> {c.channel}
                  <span>·</span>
                  <span>started {formatRelative(c.startDate ?? c.createdAt)}</span>
                </div>
                {c.budget !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Budget</span>
                      <span className="font-medium">{formatCurrency(c.spent)} / {formatCurrency(c.budget)}</span>
                    </div>
                    <Progress value={spentPct} className="h-1.5" />
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

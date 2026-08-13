'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollText, Plus, Edit, Trash2, LogIn } from 'lucide-react'
import { formatRelative } from '@/lib/crm'

interface AuditRow {
  id: string; action: string; entity: string; entityId: string | null;
  before: Record<string, unknown> | null; after: Record<string, unknown> | null;
  ip: string | null; createdAt: string;
  user?: { name: string | null; email: string } | null
}

const ACTION_ICON: Record<string, typeof Plus> = {
  create: Plus, update: Edit, delete: Trash2, login: LogIn, import: Plus, export: Edit,
}
const ACTION_COLOR: Record<string, string> = {
  create: 'text-emerald-500', update: 'text-sky-500', delete: 'text-rose-500', login: 'text-amber-500', import: 'text-violet-500', export: 'text-violet-500',
}

export function AuditView() {
  const [items, setItems] = useState<AuditRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<AuditRow[]>('/api/audit?limit=100').then(setItems).finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit log</h1>
        <p className="text-sm text-muted-foreground">{items.length} recent actions</p>
      </div>

      {loading ? <Skeleton className="h-96" /> : (
        <Card className="p-0 divide-y">
          {items.map((a) => {
            const Icon = ACTION_ICON[a.action] ?? ScrollText
            return (
              <div key={a.id} className="p-3 flex items-center gap-3">
                <Icon className={`h-4 w-4 shrink-0 ${ACTION_COLOR[a.action] ?? 'text-muted-foreground'}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm">
                    <span className="font-medium capitalize">{a.action}</span>{' '}
                    <span className="text-muted-foreground">on</span>{' '}
                    <Badge variant="outline" className="font-mono text-xs">{a.entity}</Badge>
                    {a.entityId && <span className="text-xs text-muted-foreground ml-2 font-mono">{a.entityId.slice(-8)}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {a.user?.name ?? a.user?.email ?? 'System'} · {formatRelative(a.createdAt)}
                    {a.ip && <> · {a.ip}</>}
                  </div>
                </div>
              </div>
            )
          })}
          {items.length === 0 && <div className="p-10 text-center text-muted-foreground">No activity yet.</div>}
        </Card>
      )}
    </div>
  )
}

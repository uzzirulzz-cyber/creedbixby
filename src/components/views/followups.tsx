'use client'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, CheckCircle2, Clock, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { formatRelative } from '@/lib/crm'
import { useRouter } from '@/components/router'
import type { FollowUp } from '@/lib/types'

export function FollowUpsView() {
  const [items, setItems] = useState<FollowUp[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const { toast } = useToast()
  const { navigate } = useRouter()

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await api<FollowUp[]>(`/api/followups${filter !== 'all' ? `?status=${filter}` : ''}`)
      setItems(data)
    } catch (e) {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' })
    } finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [filter])

  const markDone = async (id: string) => {
    await api(`/api/followups/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }) })
    refresh()
    toast({ title: 'Marked as done' })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Follow-ups</h1>
          <p className="text-sm text-muted-foreground">{items.length} items</p>
        </div>
        <Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Schedule</Button>
      </div>

      <Card className="p-3">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[200px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="snoozed">Snoozed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <Card className="p-0 divide-y">
          {items.map((f) => {
            const overdue = f.status === 'pending' && new Date(f.dueAt) < new Date()
            return (
              <div key={f.id} className="p-3 flex items-center gap-3">
                <button onClick={() => f.status !== 'done' && markDone(f.id)} className="shrink-0">
                  {f.status === 'done' ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <Clock className={`h-5 w-5 ${overdue ? 'text-rose-500' : 'text-amber-500'}`} />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{f.title}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="capitalize">{f.type}</span>
                    {f.lead && <> · <button onClick={() => navigate('leads', { detailId: f.lead!.id })} className="hover:text-foreground">{f.lead.name}</button></>}
                    {f.contact && <> · {f.contact.firstName} {f.contact.lastName}</>}
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className={overdue ? 'text-rose-500 font-medium' : 'text-muted-foreground'}>{formatRelative(f.dueAt)}</div>
                  {f.owner && <div className="text-muted-foreground">{f.owner.name}</div>}
                </div>
              </div>
            )
          })}
        </Card>
      )}
    </div>
  )
}
